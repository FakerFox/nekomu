// A gentle translucent human hand for petting: the cat presses its head and
// cheek into the palm (R09) and periodically reaches up with a forepaw to
// hold or press the hand (R10).
const handRig = group();
const handMesh = group(handRig);
const handMat = mat(0xf6d4b8, {
  roughness: 0.72,
  transparent: true,
  opacity: 0.56,
  depthWrite: false,
});
handRig.visible = false;

// Soft silhouette palm, wrist, thumb, and four slightly curved fingers.
oval(handMesh, handMat, 0, 0, 0, 0.043, 0.014, 0.049, false);
oval(handMesh, handMat, 0, 0.005, 0.061, 0.031, 0.013, 0.041, false);
for (let i = 0; i < 4; i++) {
  const x = (i - 1.5) * 0.0185;
  const len = [0.032, 0.037, 0.035, 0.027][i];
  const finger = group(handMesh, x, -0.002, -0.04);
  finger.rotation.x = 0.24 + 0.04 * abs(i - 1.5);
  finger.rotation.z = -(i - 1.5) * 0.04;
  oval(finger, handMat, 0, 0, -len * 0.5, 0.0082, 0.0076, len * 0.56, false);
  const tip = group(finger, 0, -0.002, -len * 0.92);
  tip.rotation.x = 0.34;
  oval(tip, handMat, 0, 0, -0.011, 0.0072, 0.0066, 0.013, false);
}
const thumb = group(handMesh, -0.041, -0.005, -0.008);
thumb.rotation.set(0.28, 0.58, 0.36, 'YXZ');
oval(thumb, handMat, 0, 0, -0.019, 0.0092, 0.0082, 0.022, false);
oval(thumb, handMat, 0, -0.005, -0.039, 0.0076, 0.007, 0.013, false);

const handInv = new T.Matrix4();
const handHeadBase = V(0, 0.305, 0.215);
let handCat = null;

function endHand(c) {
  if (handCat !== c) return;
  handCat = null;
  c.petHand = null;
  handRig.visible = false;
}

function startHand(c) {
  if (handCat && handCat !== c) {
    act(handCat, 'wait', 0.7);
  }
  handCat = c;
  c.heading = c.dir;
  c.speed = 0;
  const side = choosePaw(c, 0);
  const startLocal = V(0.055 * side, 0.355, 0.268);
  c.root.updateMatrixWorld();
  c.petHand = {
    local: startLocal.clone(),
    world: startLocal.clone().applyMatrix4(c.root.matrixWorld),
    drag: null,
    last: startLocal.clone(),
    release: -1,
    side,
    grab: null,
    nextGrab: rn(2.4, 3.6),
    furAt: 0.45,
  };
  act(c, 'pet', 7.2);
  handRig.visible = true;
  updateHand(c, 0);
}

function moveHand(event) {
  if (!handCat || paused || !handCat.petHand) return;
  const h = handCat.petHand;
  const ray = new T.Raycaster();
  ray.setFromCamera(
    new T.Vector2((2 * event.clientX) / innerWidth - 1, 1 - (2 * event.clientY) / innerHeight),
    camera,
  );
  handCat.root.updateMatrixWorld();
  handInv.copy(handCat.root.matrixWorld).invert();
  ray.ray.applyMatrix4(handInv);
  const pos = ray.ray.intersectPlane(new T.Plane(V(0, 0, 1), -0.258), V());
  if (pos) {
    pos.clamp(V(-0.24, 0.145, 0.258), V(0.24, 0.485, 0.258));
    pos.z += 0.042 * sm(0.3, 0.47, pos.y) + 0.025 * abs(pos.x);
    h.drag = pos;
    handCat.timer = max(handCat.timer, t - handCat.since + 2.8);
  }
}

function releaseHand() {
  const h = handCat?.petHand;
  if (!h?.drag) return;
  h.release = t;
  h.last.copy(h.drag);
  h.drag = null;
}

function handLocalPos(c, out = V()) {
  c.root.updateMatrixWorld();
  handInv.copy(c.root.matrixWorld).invert();
  return out.copy(c.petHand.world).applyMatrix4(handInv);
}

function updateHand(c, dt) {
  if (typeof review !== 'undefined' && review) {
    handRig.visible = false;
    return;
  }
  const h = c.petHand;
  if (!h || c.mode !== 'pet') {
    endHand(c);
    return;
  }
  const age = t - c.since;
  const target = handHeadBase.clone().add(
    V(
      0.068 * sin(age * 1.45) + 0.022 * h.side * cos(age * 2.7),
      0.052 + 0.024 * cos(age * 2.2) - 0.014 * abs(sin(age * 1.45)),
      0.056 + 0.026 * sin(age * 2.2),
    ),
  );
  if (h.drag) {
    target.copy(h.drag);
    c.timer = max(c.timer, age + 2.8);
  } else if (h.release >= 0) {
    target.lerp(h.last, sm(0.55, 0, t - h.release));
  }
  target.y += 0.085 * sm(c.timer - 0.55, c.timer, age);

  const rate = h.drag ? 12 : 7.5;
  if (dt > 0) {
    h.local.x = damp(h.local.x, target.x, rate, dt);
    h.local.y = damp(h.local.y, target.y, rate, dt);
    h.local.z = damp(h.local.z, target.z, rate, dt);
  } else {
    h.local.copy(target);
  }

  c.root.updateMatrixWorld();
  h.world.copy(h.local).applyMatrix4(c.root.matrixWorld);

  const local = handLocalPos(c, V());
  const dist = local.distanceTo(handHeadBase);

  // R10: Reach out with a front paw periodically or when the hand pulls slightly away.
  if (!h.grab && age > 0.7 && age < c.timer - 0.55) {
    const pulled = h.drag && dist > 0.145 && age > h.nextGrab - 1.6;
    if (pulled || age >= h.nextGrab) {
      const dur = rn(1.05, 1.5);
      const paw = choosePaw(c, local.x);
      const both = abs(local.x) < 0.065 && rand() < 0.36;
      const style = local.y < 0.285 ? 'press' : 'grab';
      h.grab = { start: age, dur, paw, both, style };
      h.nextGrab = age + dur + rn(2.5, 4.5);
    }
  }
  if (h.grab && age - h.grab.start > h.grab.dur) {
    h.grab = null;
  }

  if ((c.handPress || 0) > 0.45 && age >= h.furAt) {
    emitFur(c, 2 + Math.floor(Math.random() * 2), 0.14, 0.2);
    h.furAt = age + rn(0.55, 1.05);
  }

  handRig.visible = true;
  handRig.position.copy(h.world);
  handRig.quaternion.copy(c.root.quaternion);
  handRig.scale.setScalar(c.size);

  const dx = local.x - handHeadBase.x;
  const dy = local.y - handHeadBase.y;
  handMesh.rotation.set(
    cl(-0.18 + dy * 1.8, -0.42, 0.34) + 0.06 * sin(age * 3.1),
    cl(-dx * 1.4, -0.35, 0.35),
    cl(-dx * 3.2, -0.58, 0.58) + 0.05 * cos(age * 2.4),
    'YXZ',
  );
  const alpha = sm(0, 0.32, age) * sm(c.timer, c.timer - 0.4, age);
  handMat.opacity = 0.56 * alpha;
}

function handFrame(c, age, dt) {
  const active = c.mode === 'pet' && !!c.petHand;
  const weight = (c.handWeight = damp(c.handWeight || 0, active ? 1 : 0, active ? 6.5 : 8, dt));
  if (!active && weight < 0.001) {
    c.handWeight = c.handPress = c.handGrab = 0;
    return null;
  }
  const local = active ? handLocalPos(c, V()) : (c.lastHandLocal || handHeadBase).clone();
  c.lastHandLocal = local.clone();
  const dist = local.distanceTo(handHeadBase);
  const wantPress = active ? sm(0.28, 0.075, dist) * (0.78 + 0.22 * sin(age * 2.9)) : 0;
  const press = (c.handPress = damp(c.handPress || 0, wantPress, 7, dt));

  const g = active ? c.petHand.grab : null;
  const grabU = g ? (age - g.start) / g.dur : -1;
  const wantGrab = g ? sm(0, 0.24, grabU) * sm(1, 0.74, grabU) : 0;
  const grab = (c.handGrab = damp(c.handGrab || 0, wantGrab, 10, dt));

  return {
    weight,
    press,
    grab,
    local,
    paw: g ? g.paw : c.petHand?.side || 1,
    both: !!g?.both,
    style: g?.style || 'grab',
    closed: cl(weight * (0.78 + 0.2 * press)),
    age,
  };
}

// R09: Actively press the forehead and cheek into the petting hand's local position.
function handHead(c, hd, hp, headQ, look, pitch) {
  const toHand = hd.local.clone().sub(hp);
  const d = toHand.length();
  const push = hd.weight * hd.press;
  if (d > 0.001) {
    const pushDist = max(0, min(0.056, d - 0.045));
    hp.addScaledVector(toHand, (pushDist * push * 0.92) / d);
  }
  hp.y += 0.015 * push * sm(0.28, 0.39, hd.local.y);

  const targetYaw = cl(atan2(toHand.x, max(0.06, toHand.z)) * 0.72, -0.78, 0.78);
  const targetPitch = cl(
    -atan2(toHand.y - 0.012, max(0.07, hypot(toHand.x, toHand.z))) * 0.65 - 0.14 * hd.press,
    -0.58,
    0.34,
  );
  const targetRoll = cl(-toHand.x * 3.8, -0.46, 0.46) + 0.08 * sin(t * 3.4 + c.offset) * hd.press;
  const blend = hd.weight * (0.52 + 0.4 * hd.press);
  headQ.slerp(rot(mix(pitch, targetPitch, 0.85), mix(look, targetYaw, 0.85), targetRoll), blend);
}

// R10: Reach one (or both) forepaws toward the hand to gently hold or press it down.
function handLeg(c, hd, s, root, mid, ankle, toe, pawQ) {
  const g = (hd.both || s === hd.paw ? hd.grab : 0) * hd.weight;
  if (g < 0.001) return;

  const pressing = hd.style === 'press';
  const goal = hd.local.clone();
  if (pressing) {
    goal.x += hd.both ? s * 0.028 : 0;
    goal.y += 0.018 - 0.01 * sin(hd.age * 5.2);
    goal.z -= 0.01;
  } else {
    goal.x += hd.both ? s * 0.036 : s * 0.016;
    goal.y -= 0.014;
    goal.z -= 0.012 + 0.014 * sm(0.25, 0.75, g);
  }

  const offset = goal.sub(root);
  const len = offset.length();
  if (len > 0.205) offset.multiplyScalar(0.205 / len);
  goal.copy(root).add(offset);
  goal.y = max(0.04, goal.y);

  toe.lerp(goal, g);
  toe.y += 0.024 * hump(g);
  pawQ.slerp(
    pressing ? rot(0.18, -s * 0.15, s * 0.08) : rot(0.72, -s * 0.34, -s * 0.26),
    g,
  );

  const grabAnkle = toe.clone().add(V(s * 0.008, pressing ? 0.026 : -0.006, -0.032));
  ankle.lerp(grabAnkle, g);
  const grabMid = joint(root, ankle, 0.102, 0.091, -1, s);
  mid.lerp(grabMid, g);
}
