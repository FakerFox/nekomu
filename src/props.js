// Work in shelf coordinates with +z toward the open edge.
// At release the prop switches to a matching world-space parent, so hiding
// the shelf to see through the wall never hides a falling object or its pieces.
function shelfProp(id, title, spot, x, height, contactHeight, contactDepth) {
  const { shelf, top } = spot;
  const home = V(spot.offset + x, top.y + height, shelfDepth / 2 - 0.086);
  const body = group(shelf);
  const world = group();
  world.position.copy(shelf.position);
  world.quaternion.copy(shelf.quaternion);
  const p = {
    id,
    title,
    spot,
    home,
    side: Math.sign(x),
    height,
    group: body,
    world,
    state: 'ready',
    shadow: ao(shelf, home.x, home.z, 0.25, 0.24, 0.55, top.y + 0.002),
    debris: group(world),
    pieces: [],
    target: shelf.localToWorld(V(home.x, top.y, home.z)),
    touch: shelf.localToWorld(V(spot.offset + x * 0.92, top.y + contactHeight, home.z - contactDepth)),
    outward: V(0, 0, 1).applyQuaternion(shelf.quaternion),
  };
  body.userData.prop = p;
  return p;
}

function potModel(p) {
  const g = p.group;
  const clay = mat(0xc9653e),
    rim = mat(0xe88453),
    dirt = mat(0x58361e);
  cyl(g, clay, 0, -0.003, 0, 0.074, 0.054, 0.134);
  cyl(g, rim, 0, 0.056, 0, 0.078, 0.077, 0.023);
  cyl(g, pearl, 0, 0.029, 0, 0.07, 0.069, 0.009);
  cyl(g, dirt, 0, 0.067, 0, 0.068, 0.068, 0.004);
  const foliage = group(g, 0, 0.066, 0);
  const leaves = [0x788f39, 0x376d49, 0x529450, 0x9eba60].map((color) => mat(color));
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4,
      r = 0.115 - 0.008 * i,
      h = 0.045 + 0.016 * i;
    const tip = V(r * sin(a), h, r * cos(a));
    line(foliage, leaves[1], [V(), V(tip.x * 0.38, h * 0.86, tip.z * 0.38), tip], 0.0022, 5);
    oval(foliage, leaves[i % 4], ...tip, 0.033, 0.009, 0.063).rotation.set(
      0.29 - i * 0.088,
      a,
      0.25 * sin(i),
      'YXZ',
    );
  }

  // The same geometry is reused after each reset. One fallen sprig, a clump
  // of soil, loose grains and curved pieces from the pot and rolled rim.
  const sprig = foliage.clone();
  sprig.scale.y = 0.86;
  fragment(p, sprig, -0.07, 0.065, 0.081, 0.44, 1.25, -0.52);
  fragment(p, oval(p.debris, dirt, 0, 0, 0, 0.103, 0.024, 0.074), 0.02, 0.012, 0.045, 0.15);
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4;
    const arc = new T.CylinderGeometry(0.073, 0.057, 0.068 + 0.017 * sin(i), 7, 1, true, -0.46, 0.92);
    arc.translate(0, 0, -0.064);
    const m = i % 2 ? clay : rim;
    m.side = T.DoubleSide;
    const shard = mesh(p.debris, arc, m);
    fragment(
      p,
      shard,
      0.205 * sin(a),
      0.016,
      0.19 * cos(a) + 0.036,
      0.36 + 0.04 * i,
      i % 2 ? PI / 2 : -PI / 2,
      a,
    );
  }
  for (let i = 0; i < 16; i++) {
    const r = 0.005 + (i % 4) * 0.0025,
      a = i * 2.4,
      d = 0.074 + i * 0.012;
    const soil = mesh(p.debris, new T.IcosahedronGeometry(r), dirt);
    fragment(p, soil, d * sin(a), r, d * cos(a) + 0.05, 0.26 + i * 0.015);
  }
}

function chickModel(p) {
  const g = p.group;
  oval(g, mustard, 0, 0, 0, p.height, p.height, p.height);
  oval(g, pearl, 0, -0.013, 0.026, 0.043, 0.043, 0.034);
  for (const side of [-1, 1]) {
    oval(g, 0x38211b, side * 0.023, 0.016, 0.052, 0.005, 0.006, 0.005);
    oval(g, 0xf28524, side * 0.055, -0.004, 0, 0.01, 0.022, 0.029);
  }
  oval(g, 0xe8622e, 0, 0.002, 0.058, 0.014, 0.007, 0.013);
}

function photoModel(p) {
  const print = texture(256, (ctx) => {
    ctx.fillStyle = '#4e9a95';
    ctx.fillRect(0, 0, 256, 256);
    const disc = (x, y, r, color) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fillStyle = color;
      ctx.fill();
    };
    disc(202, 42, 23, '#ffe7a0');
    disc(128, 254, 72, '#f4a047');
    ctx.fillStyle = '#f4a047';
    ctx.beginPath();
    ctx.moveTo(41, 32);
    ctx.lineTo(128, 87);
    ctx.lineTo(215, 32);
    ctx.lineTo(211, 136);
    ctx.lineTo(46, 136);
    ctx.fill();
    disc(128, 135, 85, '#f4a047');
    for (const s of [-1, 1]) {
      disc(128 + s * 40, 134, 10, '#50342a');
      disc(128 + s * 19, 170, 24, '#fff5dc');
    }
    disc(128, 153, 9, '#a64a32');
  });
  const photo = group(p.group);
  box(photo, pearl, 0, 0, 0, 0.157, 0.157, 0.008);
  mesh(photo, new T.PlaneGeometry(0.134, 0.134), mat(0xffffff, { map: print }), 0, 0, 0.0045);
  fragment(p, photo.clone(), -0.015, 0.005, 0.05, 0.29, -PI / 2, 0.37);
  const rail = mat(0x99552d);
  for (const s of [-1, 1]) {
    const side = box(p.group, rail, 0.085 * s, 0, 0, 0.014, 0.184, 0.016, 0.002);
    const end = box(p.group, rail, 0, 0.085 * s, 0, 0.157, 0.014, 0.016, 0.002);
    fragment(p, side.clone(), 0.15 * s, 0.009, -0.014 * s, 0.34 + 0.07 * s, PI / 2, s * 0.7);
    fragment(p, end.clone(), 0.05 * s, 0.009, 0.043 + 0.165 * s, 0.38 - 0.08 * s, 0, s * 0.45);
  }
  const stand = box(p.group, walnut, 0, -0.035, -0.054, 0.035, 0.126, 0.009, 0.002);
  stand.rotation.x = 0.74;
  fragment(p, stand.clone(), 0.09, 0.006, 0.138, 0.41, -PI / 2, 0.26);
}

function fragment(p, mesh, x, y, z, duration, tilt = 0, angle = 0) {
  p.debris.add(mesh);
  p.pieces.push({ mesh, x, y, z, duration, tilt, angle });
}

const shelfProps = [
  shelfProp('pot', '鉢植え', shelfSpots[0], -0.252, 0.07, 0.119, 0.09),
  shelfProp('toy', 'ひよこ', shelfSpots[1], -0.238, 0.059, 0.067, 0.078),
  shelfProp('frame', '写真立て', shelfSpots[1], 0.246, 0.092, 0.126, 0.049),
];
potModel(shelfProps[0]);
chickModel(shelfProps[1]);
photoModel(shelfProps[2]);

function resetProps(only) {
  for (const p of shelfProps) {
    if (only && only !== p) continue;
    for (const c of cats) {
      if (c.mode === 'knock' && c.knockProp === p) {
        c.knockProp = null;
        act(c, 'perch', 1.4);
      }
    }
    p.spot.shelf.add(p.group, p.shadow);
    p.reviveAt = null;
    if (p.magic) p.magic.visible = false;
    p.debris.scale.setScalar(1);
    p.debris.rotation.y = 0;
    p.group.scale.setScalar(1);
    p.group.visible = true;
    p.group.position.copy(p.home);
    p.group.rotation.set(p.id === 'frame' ? -0.17 : 0, 0, 0);
    p.debris.visible = false;
    p.state = 'ready';
    p.shadow.position.set(p.home.x, p.spot.top.y + 0.002, p.home.z);
    p.shadow.material.opacity = 0.55;
  }
}
resetProps();

// A bloom at the broken pieces, a rising spiral and a last glint on the shelf.
// Each prop owns its sprites so two repairs can overlap and be reset separately.
const glintMap = texture(96, (ctx) => {
  const halo = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  halo.addColorStop(0, '#fff');
  halo.addColorStop(0.32, '#ffffff88');
  halo.addColorStop(1, '#ffffff00');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 96, 96);
  ctx.translate(48, 48);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(0, -44);
  for (let i = 0; i < 4; i++) {
    ctx.quadraticCurveTo(4, -4, 44, 0);
    ctx.rotate(PI / 2);
  }
  ctx.fill();
});
function restoreMagic(p, age) {
  if (age >= 4.2) return resetProps(p);
  if (!p.magic) {
    p.magic = group(p.world);
    for (let i = 0; i < 24; i++) {
      const material = new T.SpriteMaterial({
        map: glintMap, color: [0xffcf61, 0xfff4ad, 0x90fff3][i % 3],
        blending: i % 3 ? T.NormalBlending : T.AdditiveBlending, depthWrite: false,
      });
      p.magic.add(new T.Sprite(material));
    }
  }
  p.magic.visible = true;
  const lift = sm(0.46, 2.95, age);
  const form = sm(2.42, 3.52, age);
  const pos = p.debris.position.lerpVectors(p.brokenAt, p.home, lift);
  pos.y += 0.39 * sin(PI * lift) + 0.085 * sm(0, 0.7, age) * (1 - lift);
  p.debris.rotation.y = TAU * lift;
  p.debris.scale.setScalar(1 - sm(1.28, 2.96, age));
  p.group.visible = form > 0;
  p.group.position.copy(p.home);
  p.group.position.y += 0.1 * (1 - form);
  p.group.rotation.set(p.id === 'frame' ? -0.17 : 0, (1 - form) * PI, 0);
  p.group.scale.setScalar(form * (1 + 0.18 * sin(PI * form)));
  p.shadow.position.lerpVectors(p.brokenAt, p.home, lift);
  p.shadow.position.y = 0.003 + p.spot.top.y * lift;
  p.shadow.material.opacity = 0.36 * (1 - sm(0, 1, age)) + 0.55 * form;
  p.magic.children.forEach((spark, i) => {
    const u = cl((age - (i % 6) * 0.133) / 3.5);
    const a = i * 2.4 + age * (2.6 + i % 3);
    const r = (0.16 + 0.11 * cos(i)) * (1 - 0.5 * sin(u * PI));
    spark.position.set(pos.x + r * cos(a), pos.y + 0.12 + 0.14 * sin(i + 9 * u), pos.z + r * sin(a));
    spark.scale.setScalar((0.062 + 0.046 * sin(i + 8 * age)) * sm(0, 0.1, u) * sm(1, 0.72, u));
    spark.material.rotation = a * 0.33;
  });
}

const firstTouch = 0.78,
  swatTime = 1.62;
function startKnock(c, p) {
  if (!p || c.place !== p.spot || p.state !== 'ready') return false;
  c.knockProp = p;
  c.knockAt = null;
  c.heading = yaw(c.p, p.target);
  act(c, 'knock');
  return true;
}

function knockTick(c, age = t - c.since) {
  const p = c.knockProp;
  if (!p || c.place !== p.spot) {
    act(c, c.place ? 'perch' : 'wait', 1.2);
    return;
  }
  if (c.knockAt === null) {
    if (abs(ang(c.heading - c.dir)) > 0.036 && age < 3) return;
    // Once facing the prop, keep the same paw for the tap and push.
    c.knockPaw = choosePaw(c, localFoot(c, p.touch).x);
    c.knockAt = t;
  }
  const a = t - c.knockAt;
  // A gentle tap, then a push. The prop keeps moving independently if
  // another command arrives after that push.
  if (p.state === 'ready' && a >= swatTime) {
    p.state = 'falling';
    p.release = t;
  }
  if (a > swatTime + 0.3) c.heading = yaw(c.p, p.world.localToWorld(p.group.position.clone()));
  if (a > swatTime + 1.85) {
    c.knockProp = null;
    act(c, 'perch', 1.65);
  }
}

function knockAction(c) {
  const p = c.knockProp;
  if (!p || c.knockAt === null) return null;
  const age = t - c.knockAt;
  const probe = age < 1.18,
    a = age - (probe ? firstTouch : swatTime);
  const lift = sm(probe ? -0.54 : -0.36, -0.18, a) * sm(0.37, 0.22, a);
  const reach = sm(probe ? -0.32 : -0.14, 0, a) * sm(0.28, probe ? 0.07 : 0.12, a);
  const follow = probe ? 0 : sm(0, 0.124, a) * sm(0.29, 0.16, a);
  const watch = sm(swatTime + 0.08, swatTime + 0.54, age);
  const paw = c.knockPaw;
  return {
    knock: true,
    paw,
    kind: probe ? 'probe' : 'bat',
    lift,
    reach,
    follow,
    curl: lift * (1 - reach),
    tilt: paw * (0.56 * sm(0, 0.22, age) * sm(0.75, 0.33, age) - 0.3 * watch),
    pitch: 0.69 + 0.36 * watch,
    gaze: cl(c.turnError, -0.84, 0.84),
  };
}

function knockPaw(c, action, foot) {
  const p = c.knockProp;
  const target = localFoot(c, p.touch.clone().addScaledVector(p.outward, 0.074 * action.follow));
  target.y = (p.touch.y - c.p.y) / c.size - 0.018;
  foot.lerp(V(action.paw * 0.087, target.y + 0.04, 0.186), action.lift);
  foot.lerp(target, action.reach);
}

function stepProps(dt) {
  for (const p of shelfProps) {
    const g = p.group;
    if (p.state === 'spent' && p.reviveAt !== null && t >= p.reviveAt) p.state = 'repair';
    if (p.state === 'repair') {
      restoreMagic(p, t - p.reviveAt);
      continue;
    }
    if (p.state === 'spent') continue;
    if (p.state === 'ready') {
      const c = cats.find((c) => c.knockProp === p && c.mode === 'knock' && c.knockAt !== null);
      const a = c ? t - c.knockAt - firstTouch : -1;
      const wobble = a > 0 ? sin(25 * a) * Math.exp(-6.5 * a) : 0;
      g.rotation.x = (p.id === 'frame' ? -0.17 : 0) + 0.11 * wobble;
      g.position.z = p.home.z + p.height * 0.11 * wobble;
      continue;
    }
    if (p.state === 'falling') {
      // Slide to the edge with increasing speed. Preserve the velocity at
      // release, then let the centre of mass follow a ballistic arc.
      const age = t - p.release;
      const slide = 0.146,
        u = cl(age / slide),
        air = max(0, age - slide);
      const travel = 0.113,
        speed = (2 * travel) / slide;
      g.position.z = p.home.z + travel * u * u + speed * air;
      g.position.x = p.home.x + p.side * 0.155 * air;
      g.position.y = p.home.y - 4.905 * air * air;
      const frame = p.id === 'frame',
        toy = p.id === 'toy';
      g.rotation.x = toy
        ? (g.position.z - p.home.z) / p.height
        : frame
          ? -0.17 + 0.62 * u * u + 9.1 * air
          : 0.18 * u * u + 3.15 * air;
      if (air > 0 && g.parent !== p.world) p.world.add(g, p.shadow);
      const bottom = toy
        ? p.height
        : abs(cos(g.rotation.x)) * p.height + abs(sin(g.rotation.x)) * (frame ? 0.009 : 0.076);
      if (g.position.y <= bottom) {
        g.position.y = bottom;
        p.state = 'down';
        p.impact = t;
        p.vy = 1.96;
        p.vz = speed * 0.82;
        if (!toy) {
          g.visible = false;
          p.debris.visible = true;
          p.debris.position.set(g.position.x, 0, g.position.z);
        }
        const hit = p.world.localToWorld(g.position.clone());
        for (const cat of cats) {
          if (!cat.flight && range(cat.p, hit) < 1.6) hear(cat, hit, 1.14);
        }
      }
    }
    if (p.state === 'down') {
      if (p.id === 'toy') {
        p.vy -= 9.81 * dt;
        g.position.y += p.vy * dt;
        if (g.position.y <= p.height) {
          g.position.y = p.height;
          p.vy = p.vy < -0.34 ? -p.vy * 0.48 : 0;
          p.vz *= Math.exp(-3.9 * dt);
        }
        g.position.z += p.vz * dt;
        g.rotation.x += (p.vz * dt) / p.height;
        if (p.vz < 0.018 && p.vy === 0) p.state = 'spent';
      } else {
        const age = t - p.impact;
        for (const part of p.pieces) {
          const { mesh, x, y, z, duration, tilt, angle } = part;
          const u = cl(age / duration),
            slide = u * (2 - u);
          // Small fragments kick up, fan out and come to rest, face up.
          const bounce = 4.905 * duration * duration * u * (1 - u) * 0.45;
          mesh.position.set(x * slide, y + bounce + 0.035 * (1 - u), z * slide);
          mesh.rotation.set(tilt + 0.65 * (1 - u), angle + 2 * (1 - u), 0, 'YXZ');
        }
        if (age >= 0.6) {
          p.state = 'spent';
          p.brokenAt = p.debris.position.clone();
          p.reviveAt = t + rn(120, 210);
        }
      }
    }
    const onShelf = g.parent === p.spot.shelf;
    p.shadow.position.set(g.position.x, onShelf ? p.spot.top.y + 0.002 : 0.003, g.position.z);
    p.shadow.material.opacity = onShelf ? 0.55 : 0.45 - 0.36 * sm(0.07, 0.74, g.position.y);
  }
}
