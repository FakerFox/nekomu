// A shared feather wand. Coordinates here are relative to the cat, in metres.
const wandRig = group();
const tassel = group(wandRig);
const handle = group(wandRig);
const wandGold = mat(0xe7a440, { metalness: 0.28 });
const plumage = group(tassel);
const wandAxis = V(0, 1, 0);
wandRig.visible = false;

function feather(color, length, width, lean, twist) {
  const base = group(plumage);
  base.rotation.set(0.22, twist, lean, 'ZXY');
  const shape = new T.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(-1.45, -0.29, -0.9, -0.72, 0.46, -1);
  shape.bezierCurveTo(1.12, -0.61, 1.14, -0.22, 0, 0);
  const vane = mesh(base, new T.ShapeGeometry(shape, 14), mat(color, { side: T.DoubleSide }), 0, 0, 0);
  vane.scale.set(width, length, 1);
  const silk = mat(0xffedc1);
  for (const side of [-1, 1]) {
    line(
      base,
      silk,
      [
        V(0, 0, side * 0.0005),
        V(-0.002, -length * 0.38, side * 0.0005),
        V(width * 0.32, -length * 0.91, side * 0.0005),
      ],
      0.0007,
    );
  }
}
feather(0xf3b34e, 0.097, 0.018, -0.76, -0.25);
feather(0x197671, 0.113, 0.019, 0.75, 0.6);
feather(0xe76147, 0.099, 0.019, 0.12, -0.6);
feather(0x53baad, 0.075, 0.015, -0.35, 0.3);
oval(tassel, 0xfdf0cf, 0, 0, 0, 0.029, 0.031, 0.029);
oval(tassel, wandGold, 0, 0.029, 0, 0.014, 0.015, 0.014);
cyl(handle, 0xa2653c, 0, 0.32, 0, 0.009, 0.004, 0.64, 16);
cyl(handle, teal, 0, 0.55, 0, 0.013, 0.013, 0.155, 18);
for (const y of [0.01, 0.47, 0.63])
  cyl(handle, wandGold, 0, y, 0, y < 0.1 ? 0.007 : 0.014, y < 0.1 ? 0.007 : 0.014, 0.009, 18);
const cord = mesh(wandRig, new T.CylinderGeometry(0.0014, 0.0014, 1, 8), 0x7b5333, 0, 0, 0, false);
let wandCat = null;
function endWand(c) {
  if (wandCat !== c) return;
  wandCat = null;
  c.feather = null;
  wandRig.visible = false;
}
function startWand(c, mode) {
  if (wandCat && wandCat !== c) {
    act(wandCat, 'wait', 0.7);
  }
  wandCat = c;
  c.heading = c.dir;
  c.speed = 0;
  c.feather = {
    position: V(0.18, 0.41, 0.37),
    swing: V(),
    velocity: V(),
    paw: 0,
    next: 0,
    stroke: null,
    drag: null,
    release: -1,
  };
  act(c, mode, mode === 'wand' ? 6.6 : 8.2);
  wandRig.visible = true;
  updateWand(c, 0);
}

function cheekContact(age) {
  return sm(0.8, 1.48, age) * sm(3.11, 2.74, age) + sm(3.65, 4.25, age) * sm(6.24, 5.74, age);
}

function moveFeather(event) {
  if (!wandCat || paused) return;
  const w = wandCat.feather;
  const ray = new T.Raycaster();
  ray.setFromCamera(
    new T.Vector2((2 * event.clientX) / innerWidth - 1, 1 - (2 * event.clientY) / innerHeight),
    camera,
  );
  const inverse = wandCat.root.matrixWorld.clone().invert();
  ray.ray.applyMatrix4(inverse);
  const position = ray.ray.intersectPlane(new T.Plane(V(0, 0, 1), -0.305), V());
  if (position) {
    w.drag = position.clamp(V(-0.335, 0.115, 0.305), V(0.335, 0.475, 0.305));
    wandCat.timer = max(wandCat.timer, t - wandCat.since + 2.4);
  }
}

function releaseFeather() {
  const w = wandCat?.feather;
  if (!w?.drag) return;
  w.release = t;
  w.last = w.drag;
  w.drag = null;
}

function updateWand(c, dt) {
  const w = c.feather;
  const age = t - c.since;
  const brushing = c.mode === 'wand';
  const target = V(0, 0.325 + 0.054 * cos(4.4 * age), 0.366);
  if (brushing) {
    const cheek = c.head
      .clone()
      .add(V(-0.088, -0.002 + 0.025 * sin(age * 5.3), 0.024 + 0.03 * cos(age * 4.4)));
    target.x = -0.146 + 0.076 * cos(age * 3.3);
    target.lerp(cheek, cheekContact(age));
  } else {
    // Cross an accessible part of the arc on each pass. Pull the tuft
    // above paw height between passes, including after a successful tap.
    const phase = age * 2.58;
    target.set(0.168 * sin(phase), 0.285 + 0.103 * cos(phase * 2), 0.334 + 0.038 * cos(phase * 2));
    if (w.drag) {
      target.copy(w.drag);
      c.timer = max(c.timer, age + 2.4);
    } else if (w.release >= 0) target.lerp(w.last, sm(0.48, 0, t - w.release));
  }
  w.velocity.addScaledVector(w.swing, -133 * dt).multiplyScalar(Math.exp(-6.6 * dt));
  w.swing.addScaledVector(w.velocity, dt);
  w.position.copy(target).add(w.swing);
  w.position.y = max(w.position.y, 0.115);
  if (!brushing) attemptTap(c, w, age);

  wandRig.position.copy(c.p);
  wandRig.quaternion.copy(c.root.quaternion);
  wandRig.scale.setScalar(c.size);
  const tip = handle.position;
  tip.set(w.position.x * 0.76 + 0.033, target.y + 0.19, target.z + 0.067);
  handle.quaternion.setFromUnitVectors(wandAxis, V(0.26, 0.6, 0.82).normalize());
  tassel.position.copy(w.position);
  plumage.rotation.set(
    0.13 + 0.36 * w.velocity.z,
    age * 1.18,
    0.12 * sin(6.5 * age) + 0.4 * w.velocity.x + 0.25 * cos(age * 2.58),
  );
  const cordLine = tip.clone().sub(w.position);
  cord.position.copy(w.position).lerp(tip, 0.5);
  cord.scale.y = cordLine.length();
  cord.quaternion.setFromUnitVectors(wandAxis, cordLine.normalize());
}
function attemptTap(c, w, age) {
  const pos = w.position;
  if (!w.stroke && age > 0.43 && age > w.next && pos.y < 0.275 && Math.abs(pos.x) < 0.184 && pos.z < 0.36) {
    w.paw = choosePaw(c, pos.x);
    w.stroke = { start: age, hit: false, goal: pos.clone() };
  }
  const stroke = w.stroke;
  if (!stroke) return;
  const dt = age - stroke.start;
  if (dt <= 0.19) {
    stroke.goal.copy(pos).clamp(V(-0.164, 0.076, 0.23), V(0.164, 0.255, 0.318));
  }
  if (!stroke.hit && dt >= 0.18 && dt < 0.22 && stroke.goal.distanceTo(pos) < 0.037) {
    stroke.hit = true;
    w.velocity.set(-w.paw * 1.45, 1.67, 0.52);
  }
  if (dt > 0.46) {
    w.stroke = null;
    w.next = age + 0.29;
  }
}
function featherAction(c, age) {
  const w = c.feather,
    pos = w.position;
  const cheek = c.mode === 'wand' ? cheekContact(age) : 0;
  const stroke = w.stroke;
  const time = stroke ? age - stroke.start : -1;
  const lift = sm(0, 0.13, time) * sm(0.46, 0.26, time);
  const reach = sm(0.082, 0.18, time) * sm(0.34, 0.212, time);
  const follow = sm(0.18, 0.249, time) * sm(0.36, 0.27, time);
  return {
    feather: true,
    cheek,
    paw: stroke ? w.paw : 0,
    kind: 'bat',
    lift,
    reach,
    follow,
    curl: lift * (1 - reach),
    tilt: cheek * (0.95 + 0.25 * sin(4.5 * age)),
    gaze: mix(atan2(pos.x, max(0.105, pos.z - 0.18)) * 0.76, -0.18, cheek),
    pitch: mix(atan2(0.293 - pos.y, 0.207), -0.29 - 0.106 * cos(4.6 * age), cheek),
  };
}
function featherPaw(c, action, foot) {
  const { paw, lift, reach, follow } = action;
  foot.lerp(V(0.093 * paw, 0.195, 0.204), lift);
  foot.lerp(c.feather.stroke.goal, reach);
  foot.x -= paw * 0.066 * follow;
  foot.y += 0.04 * follow;
}
