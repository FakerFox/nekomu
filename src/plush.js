// The two halves share a seam at x = 0. Keep the actual cloth meshes when
// the seam gives way, so each cat can leave with the end it was biting.
const plushRoom = group(), plushModels = new Map(), plushPool = [];
const plushNames = { bear: 'くま', bunny: 'うさぎ', fish: 'さかな' };
const plushCream = cloth(0xfff4da), plushInk = mat(0x35212a), stuffing = mat(0xfffaed);

function plushModel(kind, outfit = 0) {
  const key = kind + ':' + outfit;
  if (plushModels.has(key)) return plushModels.get(key).clone();
  const style = plushStyle(outfit);
  const model = new T.Group(), front = group(model), back = group(model);
  const fish = kind === 'fish', bunny = kind === 'bunny';
  const fabric = cloth(fish ? 0x38babe : bunny ? 0xffa2b8 : 0xc47a3c);
  const trim = style?.fabric ?? cloth(fish ? 0xff914b : bunny ? 0xdd4d70 : 0x309893);
  function buttonEye(parent, x, y, z, s = 1) {
    oval(parent, plushInk, x, y, z, 0.0045, 0.0051, 0.0039);
    oval(parent, 0xffffff, x - 0.0013, y + 0.0017, z + 0.0033 * s, 0.0014, 0.0014, 0.001, false);
  }
  if (fish) {
    oval(front, fabric, -0.039, 0, 0, 0.057, 0.046, 0.034);
    oval(back, style?.cut ? style.fabric : fabric, 0.035, 0, 0, 0.051, 0.036, 0.029);
    if (style) dressFish(front, back, style);
    oval(front, trim, -0.018, 0.039, 0, 0.031, 0.018, 0.01).rotation.z = 0.32;
    oval(front, plushCream, -0.022, 0, 0, 0.013, 0.047, 0.035);
    for (const s of [-1, 1]) {
      buttonEye(front, -0.066, 0.009, s * 0.03, s);
      line(front, plushInk, [V(-0.092, -0.006, s * 0.011), V(-0.083, -0.01, s * 0.019), V(-0.078, -0.006, s * 0.023)], 0.0013);
      oval(back, style?.cut ? style.seam : trim, 0.024, -0.006, 0.03 * s, 0.022, 0.012, 0.008).rotation.z = -0.35;
      oval(back, trim, 0.085, 0.017 * s, 0, 0.032, 0.016, 0.012).rotation.z = s * 0.65;
    }
  } else {
    // The animals lie across the mouth, with their faces looking out.
    const face = group(front, -0.045), body = group(back, 0.037);
    face.rotation.z = body.rotation.z = PI / 2;
    oval(face, fabric, 0, 0, 0, 0.052, 0.046, 0.04);
    oval(body, style?.cut === 1 ? style.fabric : style?.cut === 2 ? plushCream : fabric, 0, 0, 0, 0.039, 0.05, 0.032);
    if (!style?.cut) {
      oval(body, plushCream, 0, -0.006, 0.02, 0.027, 0.034, 0.015);
      for (let i = 0; i < 15; i++) {
        const a = (TAU * i) / 15;
        oval(body, fabric, 0.021 * cos(a), 0.026 * sin(a) - 0.006, 0.0295, 0.001, 0.003, 0.001, false).rotation.z = a;
      }
    }
    for (const s of [-1, 1]) {
      const ear = group(face, 0.031 * s, 0.034);
      ear.name = s > 0 ? 'earLeft' : 'earRight';
      ear.rotation.z = -s * (bunny ? 0.26 : 0.6);
      oval(ear, fabric, 0, 0.011, 0, 0.017, bunny ? 0.042 : 0.019, 0.013);
      oval(ear, bunny ? trim : plushCream, 0, 0.012, 0.01, 0.01, bunny ? 0.031 : 0.011, 0.004);
      buttonEye(face, 0.021 * s, 0.006, 0.036);
      oval(face, 0xff8380, 0.03 * s, -0.005, 0.032, 0.006, 0.003, 0.002);
      oval(body, fabric, s * 0.04, 0.01, 0, 0.014, 0.029, 0.017).rotation.z = s * 0.57;
      oval(body, fabric, s * 0.026, -0.038, 0.008, 0.021, 0.025, 0.024);
      oval(body, plushCream, s * 0.026, -0.043, 0.028, 0.012, 0.013, 0.005);
      if (!style) oval(face, trim, s * 0.012, -0.043, 0.022, 0.014, 0.01, 0.008).rotation.z = s * 0.22;
    }
    oval(face, plushCream, 0, -0.011, 0.036, 0.021, 0.016, 0.009);
    oval(face, plushInk, 0, -0.006, 0.045, 0.006, 0.004, 0.0025);
    line(face, plushInk, [V(0, -0.008, 0.046), V(0, -0.013, 0.046), V(0.006, -0.016, 0.045)], 0.001);
    if (style) dressPlush(face, body, style);
    else oval(face, trim, 0, -0.043, 0.027, 0.008, 0.008, 0.007);
  }
  for (const half of [front, back]) {
    const tufts = group(half);
    tufts.name = 'stuffing';
    tufts.visible = false;
    const s = half === front ? 1 : -1;
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4;
      oval(tufts, stuffing, s * (0.006 + 0.004 * cos(3 * a)), 0.02 * cos(a), 0.015 * sin(a), 0.015, 0.014, 0.012);
    }
    line(tufts, trim, [V(0, 0, 0.018), V(0.022 * s, -0.014, 0.021), V(0.031 * s, -0.033, 0.013)], 0.0013);
  }
  for (const part of [model, front, back]) part.userData.outfit = outfit;
  plushModels.set(key, model);
  return model.clone();
}

function plushPiece(kind, model, side = 0) {
  // Reuse the shadows and glints as well as the shared model geometry.
  let p = plushPool.find((p) => !p.root.visible);
  if (!p) {
    p = { root: group(plushRoom), shadow: ao(plushRoom, 0, 0, 0.31, 0.19, 0.5) };
    plushPool.push(p);
  }
  p.root.add(model);
  p.root.visible = p.shadow.visible = true;
  p.root.scale.setScalar(1);
  p.shadow.scale.x = side ? 0.58 : 1;
  const height = kind === 'fish' ? 0.037 : side === 1 ? 0.032 : 0.04;
  return Object.assign(p, {
    kind, model, side, height, outfit: model.userData.outfit, itemId: null,
    vy: 0, falling: false, skyDrop: false, driftPhase: 0, dropped: false, claimedBy: null,
    vanishAt: Infinity, biteAt: null, napRequested: false,
    found: false, sleepAfterCarry: true,
  });
}

function approachPlush(c, p, found = false, sleepAfterCarry = false) {
  const target = p.root.position;
  const dir = yaw(c.p, target);
  for (const offset of [0, 0.52, -0.52, 1.05, -1.05, 1.57, -1.57, 2.1, -2.1, 2.62, -2.62, PI]) {
    const q = ahead(target, dir + offset, -0.287 * c.size);
    q.y = 0;
    if (!valid(q) || !clear(q, 0.31, c)) continue;
    p.found = found;
    p.biteAt = null;
    p.napRequested = false;
    p.sleepAfterCarry = sleepAfterCarry;
    p.dropped = false;
    p.claimedBy = c;
    p.vanishAt = Infinity;
    c.plush = p;
    go(c, q, 'plushSearch');
    return true;
  }
  return false;
}

function dropPlushFromSky(kind) {
  const outfit = 1 + crypto.getRandomValues(new Uint32Array(1))[0] % outfitCount;
  const p = plushPiece(kind, plushModel(kind, outfit));
  const spot = pickSkyDropSpot(0.55);
  const facing = rn(-PI, PI);
  p.root.position.set(spot.x, rn(2.35, 2.75), spot.z);
  p.root.quaternion.copy(rot(-PI / 2 + rn(-0.45, 0.45), facing, rn(-0.5, 0.5)));
  p.floorQ = rot(-PI / 2, facing);
  p.falling = true;
  p.skyDrop = true;
  p.dropped = true;
  p.claimedBy = null;
  p.vy = -0.32;
  p.driftPhase = rn(0, TAU);
  p.vanishAt = t + rn(28, 42);
  return p;
}

function claimDroppedPlush(p) {
  if (!p.root.visible || p.falling || !p.dropped || p.claimedBy) return false;
  const seeker = chooseToySeeker(p.root.position);
  if (!seeker) return false;
  return approachPlush(seeker, p, false, true);
}

function claimDroppedPlushFor(c) {
  if (c.plush || c.flight || c.place || c.partner || c.exit || c.den || c.thunder) return false;
  let best = null, bestD = Infinity;
  for (const p of plushPool) {
    if (!p.root.visible || p.falling || !p.dropped || p.claimedBy || t >= p.vanishAt) continue;
    const d = range(c.p, p.root.position);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (!best) return false;
  return approachPlush(c, best, false, true);
}

function offerPlush(c, kind) {
  if (c && c.favoritePlush?.kind === kind) {
    if (!seekFavorite(c, true)) {
      act(c, 'wait', 1.1);
      notify('今はぬいぐるみの周りが混んでいます');
    } else if (c === selected) focusMode(true);
    return;
  }
  dropPlushFromSky(kind);
}

// Remember the actual toy, including a torn end. When tastes change only
// the previous favourite goes back on the ordinary cleanup timer.
function keepPlush(c) {
  if (c.favoritePlush && c.favoritePlush !== c.plush) c.favoritePlush.vanishAt = t + rn(16, 26);
  c.favoritePlush = c.plush;
  c.plush.vanishAt = Infinity;
  c.plush.itemId ??= T.MathUtils.generateUUID();
  const { itemId, kind, side, outfit } = c.plush;
  pets[c.id].favorite = { itemId, kind, side, outfit };
  scheduleHouseholdSave();
}

function restoreFavorite(c) {
  const saved = pets[c.id].favorite;
  if (!saved || c.favoritePlush) return;
  const { kind, side, itemId } = saved;
  let model = plushModel(kind, saved.outfit);
  if (side) {
    model = model.children[side < 0 ? 0 : 1];
    exposeStuffing(model, side);
  }
  const p = plushPiece(kind, model, side);
  p.itemId = itemId;
  p.root.position.copy(pickSkyDropSpot(0.32));
  p.root.position.y = p.height;
  p.floorQ = rot(-PI / 2, rn(-PI, PI));
  p.root.quaternion.copy(p.floorQ);
  p.shadow.position.set(p.root.position.x, 0.003, p.root.position.z);
  p.seekAt = t + rn(18, 36);
  c.favoritePlush = p;
}

function releasePlush(c) {
  const p = c.plush;
  c.plush = null;
  c.hugPlan = c.hugFrame = null;
  p.claimedBy = null;
  p.dropped = false;
  p.skyDrop = false;
  if (p === c.favoritePlush) p.seekAt = t + rn(18, 36);
  else p.vanishAt = t + rn(16, 26);
  if (c.mode === 'plushSearch') return;
  p.falling = true;
  p.vy = 0;
  const along = V(1, 0, 0).applyQuaternion(p.root.quaternion);
  p.floorQ = rot(-PI / 2, atan2(-along.z, along.x));
}

function seekFavorite(c, requestedByUser = false) {
  const p = c.favoritePlush;
  if (!p || c.plush || c.flight || c.place || c.partner || c.exit || c.den || c.thunder) return false;
  if (!requestedByUser && (p.falling || t < p.seekAt || c.flock || !autonomousAllowed(c))) return false;
  const sleepAfterCarry = requestedByUser || c.needs.sleep > 0.32 || rand() < 0.32;
  if (approachPlush(c, p, true, sleepAfterCarry)) return true;
  p.seekAt = t + 5;
  return false;
}

function napWithPlush(c) {
  if (c.mode === 'plushNap') return;
  if (c.mode === 'tug' && !c.plush) {
    // Both cats have a bite. Transfer the toy before releasing the pair.
    c.plush = c.partner.plush;
    c.partner.plush = null;
  }
  const p = c.plush;
  // A sleep command during the fall waits for the actual pickup.
  if (c.mode === 'plushSearch' || (c.mode === 'plushPick' && (p.biteAt === null || t - p.biteAt < 1.56))) {
    p.napRequested = true;
    return;
  }
  c.hugPlan = planHug(c, p);
  p.claimedBy = c;
  if (c.mode === 'tug' || c.mode === 'plushRecoil') {
    // The other cat releases its end before this one folds it against
    // the chest. Start at the shared seam, even if the challenger won.
    const { position, quaternion, scale } = p.root;
    c.hugPlan.handoff = { pos: position.clone(), q: quaternion.clone(), stretch: scale.x };
  }
  p.foldedEar = p.model.getObjectByName(c.id % 2 ? 'earRight' : 'earLeft');
  keepPlush(c);
  c.lastPlush = p.kind;
  cancelPair(c);
  c.speed = 0;
  c.heading = c.dir;
  act(c, 'plushNap', c.habit.linger ? rn(50, 78) : rn(28, 42));
  if (c === selected && !overview) {
    camAngle = c.dir + (c.id % 2 ? -1 : 1) * 1.12;
    elev = 0.38;
  }
}

// Keep one decision for the whole nap. A familiar toy, a cat that seeks
// affection and its current mood all affect whether it mouths the cloth.
function planHug(c, p) {
  const cuddly = habitKey(c) === 'cuddly';
  const familiar = c.favoritePlush === p || p.found;
  const chance = 0.12 + (cuddly ? 0.43 : 0) + (familiar ? 0.19 : 0) + 0.22 * c.needs.affection;
  const draw = nextSeed(seed ^ Math.imul(c.id + 1, 0x9e3779b9) ^ Math.floor(t * 1000)) / 4294967296;
  return {
    mouthUntil: !p.side && draw < chance ? 5.4 + (cuddly ? 4 : 0) + 3.5 * draw : 0,
    interval: (cuddly ? 8.4 : 10.7) + 3.4 * draw,
    warmth: cl(0.34 + (cuddly ? 0.32 : 0) + (familiar ? 0.18 : 0) + 0.26 * c.needs.affection),
  };
}

// Chest, paws and muzzle share one soft toy in the reclining cat's frame.
// The paws close first. The chin follows as the toy comes in to the chest.
function plushHugFrame(c, age, down, side) {
  const p = c.plush;
  const { mouthUntil, interval, warmth } = c.hugPlan;
  const cycle = age % interval;
  const squeeze = restPulse(cycle, 1.12, 1.94, 2.84 + warmth, 5.2) * (age < interval ? 1 : 0.56 + 0.36 * warmth);
  const snug = sm(0.84, 1.58, age);
  const bite = mouthUntil ? restPulse(age, 1.33, 2.06, mouthUntil, mouthUntil + 1.32) : 0;
  const breath = 0.0017 * sin(2.1 * (t + c.offset));
  const size = c.size;
  const center = V(
    side * (0.103 - 0.028 * snug - 0.015 * squeeze + 0.008 * c.plump),
    max(0.060, 0.059 / size) + breath + 0.004 * squeeze,
    0.145 - 0.013 * snug + 0.01 * bite + (p.side ? 0.015 : p.kind === 'bunny' ? -0.011 : 0),
  );
  const tilt = 0.12 + 0.085 * bite;
  const q = rot(-0.37, side * (PI / 2 + 0.16), side > 0 ? -tilt : -PI + tilt);
  // The bite falls on the upper seam, just behind the face of the toy.
  const edge = V(p.kind === 'fish' ? -0.084 : -0.086, 0, -0.015 * (1 - 0.081 * squeeze))
    .applyQuaternion(q).divideScalar(size).add(center);
  return { center, q, edge, bite, snug, squeeze, down, size, thin: p.kind === 'fish' };
}

function hugPlush(r, upper, mid, ankle, toe, pawQ, inverse) {
  const h = r.hug;
  const weight = sm(upper ? 0.46 : 0.29, upper ? 0.99 : 0.85, r.down);
  const s = r.side, pull = h.squeeze;
  const pad = cl((h.thin ? 0.89 : 1) / h.size, 0.88, 1.06);
  const aim = (v, x, y, z) => v.lerp(V(x * s, y, z).applyMatrix4(inverse), weight);
  const around = (v, x, y, z) => aim(v, s * h.center.x + x * pad,
    max(0.021, h.center.y + y * pad), h.center.z + z);
  if (upper) {
    aim(mid, 0.006 - 0.01 * pull, 0.122 + 0.002 * sin(r.breath), 0.058 + 0.017 * pull);
    around(ankle, 0.018 + 0.009 * pull, 0.052 - 0.011 * pull, -0.019);
    around(toe, 0.05 - 0.004 * pull, 0.023 - 0.029 * pull, -0.016);
    toe.addScaledVector(V(0, 1, 0).applyMatrix4(inverse), 0.038 * hump(weight));
  } else {
    aim(mid, -0.006, 0.025, 0.06 + 0.013 * pull);
    around(ankle, -0.008, -0.041, 0.004);
    around(toe, 0.03, -0.037 + 0.006 * pull, 0.017);
  }
  const wrist = upper ? rot(1.03 + 0.45 * pull, 1.26 * s, -0.19 * s) : rot(-0.24, 1.25 * s);
  pawQ.slerp(rot(0, 0, -r.angle[2]).multiply(wrist), weight);
}

function carryPlush(c) {
  const p = c.plush;
  if (c.lastPlush === p.kind || (!c.favoritePlush && c.needs.sleep >= 0.48)) keepPlush(c);
  c.lastPlush = p.kind;
  if (p.napRequested) return napWithPlush(c);
  if (p === c.favoritePlush) return go(c, choose(c, 0.92, c.dir, 0.48), 'carry');
  const rivals = cats.filter((o) =>
    o !== c && isResident(o) && !o.exit && !o.thunder && !o.partner && !o.place &&
    !o.flight && !o.den && !o.reserved && (free(o) && !guardsRest(o) || o.mode === 'roll')
  ).sort((a, b) => range(a.p, c.p) - range(b.p, c.p));
  for (const o of rivals) {
    // Leave room to walk with the prize before the other cat catches up.
    const gap = (c.size + o.size) * 0.278 + 0.12;
    for (const offset of [0, 0.72, -0.72, 1.45, -1.45, 2.2, -2.2, PI]) {
      const dir = c.dir + offset;
      const q = ahead(c.p, dir, 0.83), r = ahead(q, dir, gap);
      if (!valid(q) || !valid(r) || !clear(q, 0.36, c, o) || !clear(r, 0.36, c, o)) continue;
      if (range(o.p, q) < 0.37) continue;
      disconnect(o);
      c.partner = o;
      o.partner = c;
      c.social = o.social = 'plush';
      c.lead = true;
      o.lead = false;
      go(c, q, 'meet');
      go(o, r, 'meet');
      return;
    }
  }
  go(c, choose(c, rn(1.6, 2.25)), 'carry');
}

function exposeStuffing(half, side) {
  half.getObjectByName('stuffing').visible = true;
  half.position.x = -side * 0.046;
}

function ripPlush(c) {
  const o = c.partner, p = c.plush;
  const [front, back] = p.model.children;
  const q = plushPiece(p.kind, back, 1);
  p.side = -1;
  p.shadow.scale.x = 0.58;
  const seam = p.root.position.clone();
  const stretch = p.root.scale.x;
  for (const [piece, half] of [[p, front], [q, back]]) {
    exposeStuffing(half, piece.side);
    piece.root.quaternion.copy(p.root.quaternion);
    // Move the pivot to the torn half without moving the cloth itself.
    piece.root.position.copy(seam).add(V(-half.position.x * stretch, 0, 0).applyQuaternion(piece.root.quaternion));
    piece.root.scale.x = stretch;
    piece.releasePose = { pos: piece.root.position.clone(), q: piece.root.quaternion.clone(), stretch };
  }
  puffStuffing(seam);
  cancelPair(c);
  o.plush = q;
  // Sometimes both leave with a souvenir. More often one drops its end.
  const take = rand();
  p.take = take < 0.68;
  q.take = take > 0.48;
  for (const k of [c, o]) act(k, 'plushRecoil', 0.55);
}

function plushTick(c, age) {
  const p = c.plush;
  if (c.mode === 'plushPick') {
    if (p.biteAt === null && !p.falling && age > (p.found ? 0.35 : 0.84) && abs(ang(c.heading - c.dir)) < 0.08) {
      p.biteAt = t;
      p.biteFrom = p.root.position.clone();
    }
    if (p.biteAt !== null && t - p.biteAt > 1.56) carryPlush(c);
  } else if (c.mode === 'tug') {
    c.heading = yaw(c.p, c.partner.p);
    if (p && age > c.timer) ripPlush(c);
  } else if (age > c.timer) {
    if (p.take) go(c, choose(c, rn(1.25, 2.1), c.dir + PI + rn(-0.8, 0.8)), 'carry');
    else act(c, 'plushDrop', 1.4);
  }
}

const tugGripTime = 0.2;
function tugPull(c, age) {
  // Take up the slack together, then trade quick pulls with a brief hold
  // at each end. Both cats lean back together for the final tear.
  const elapsed = max(0, age - tugGripTime);
  const beat = sin(7.6 * elapsed + 0.52 * sin(4.5 * elapsed));
  const yank = (c.lead ? 1 : -1) * 1.65 * (2 * sm(-0.94, 0.94, beat) - 1);
  return mix(0.52 * sm(0, tugGripTime, age) + yank, 1, sm(2.8, 3.4, age));
}

// Sample after both head matrices have been posed for this frame. The
// bite is at the lip line, a little above the centre of the soft toy.
function plushGrip(c) {
  const grip = V(0, -0.032, 0.069).applyMatrix4(c.m[39]);
  grip.multiplyScalar(c.size).applyQuaternion(c.root.quaternion).add(c.p);
  grip.y -= 0.031;
  return grip;
}

function posePlush(pieces = plushPool) {
  for (const c of cats) {
    const p = c.plush;
    if (!p || c.mode === 'plushSearch') continue;
    const root = p.root, age = t - c.since;
    const bite = c.mode === 'plushPick' ? (p.biteAt === null ? -1 : t - p.biteAt) : 2;
    if (bite < 0.63) continue;
    const a = plushGrip(c);
    const sway = sin(c.phase * TAU) * sm(0.05, 0.5, c.actual);
    const held = rot(-0.29 + 0.08 * sway, c.dir + c.look, 0.09 * sway - 0.3 * c.turn);
    a.y = max(a.y, p.height);
    if (c.mode === 'plushPick') {
      root.position.lerpVectors(p.biteFrom, a, sm(0.63, 0.83, bite));
      root.quaternion.copy(p.floorQ).slerp(held, sm(0.78, 1.32, bite));
    } else if (c.mode === 'plushNap') {
      const h = c.hugFrame;
      if (!h) continue;
      const hug = sm(0.19, 0.91, h.down);
      const chest = h.center.clone().multiplyScalar(c.size).applyQuaternion(c.root.quaternion).add(c.p);
      root.position.lerpVectors(a, chest, hug);
      root.quaternion.copy(held).slerp(h.q.clone().premultiply(c.root.quaternion), hug);
      root.scale.set(1, 1 - 0.054 * h.squeeze, 1 - 0.081 * h.squeeze);
      const start = c.hugPlan.handoff;
      if (start && age < 0.32) {
        const left = 1 - sm(0, 0.32, age);
        root.position.lerp(start.pos, left);
        root.quaternion.slerp(start.q, left);
        root.scale.x = mix(1, start.stretch, left);
      }
      // Fold the soft ear away from the cat's cheek as it leans in.
      if (p.foldedEar) p.foldedEar.rotation.x = hug * (0.6 + 0.28 * h.squeeze);
    } else if (c.mode === 'tug') {
      const b = plushGrip(c.partner);
      const grip = sm(0, tugGripTime, age);
      // Fit the cloth between the bites, stretching only along the seam's normal.
      const across = rot(0, yaw(a, b) - PI / 2, atan2(b.y - a.y, range(a, b)));
      root.position.copy(a).lerp(b, 0.5 * grip);
      root.quaternion.copy(held).slerp(across, grip);
      root.scale.x = mix(1, cl(a.distanceTo(b) / 0.132, 0.66, 1.62), grip);
    } else if (c.mode === 'plushRecoil') {
      const start = p.releasePose;
      const recover = sm(0, 0.14, age);
      root.position.lerpVectors(start.pos, a, recover);
      root.quaternion.copy(start.q).slerp(held, sm(0.08, 0.55, age));
      root.scale.x = mix(start.stretch, 1, recover);
    } else {
      root.position.copy(a);
      root.quaternion.copy(held);
    }
  }
  for (const p of pieces) {
    if (!p.root.visible) continue;
    const pos = p.root.position;
    p.shadow.position.set(pos.x, 0.002, pos.z);
    const along = V(1, 0, 0).applyQuaternion(p.root.quaternion);
    p.shadow.rotation.z = atan2(-along.z, along.x);
    p.shadow.material.opacity = p.root.scale.y * (0.53 - 0.43 * sm(0.04, 1.8, pos.y));
  }
}

const cottonPuffs = [];
function puffStuffing(seam, floorY = 0) {
  let puff = cottonPuffs.find((g) => !g.visible);
  if (!puff) {
    puff = group(plushRoom);
    for (let i = 0; i < 10; i++) {
      const tuft = group(puff);
      tuft.rotation.z = i * 2.4;
      oval(tuft, stuffing, 0, 0, 0, 0.85, 0.78, 0.95, false);
      oval(tuft, stuffing, 0.56, 0.32, 0, 0.66, 0.59, 0.68, false);
      oval(tuft, stuffing, -0.67, 0.12, 0, 0.59, 0.62, 0.58, false);
    }
    cottonPuffs.push(puff);
  }
  puff.visible = true;
  puff.position.copy(seam);
  puff.userData.start = t;
  puff.userData.floorY = floorY;
}

function vanishPlush(p, age) {
  const root = p.root;
  if (age >= 1.9) {
    root.clear();
    p.model = null;
    if (p.magic) p.magic.visible = false;
    p.shadow.visible = root.visible = false;
    return;
  }
  p.magic ||= magicGlints(plushRoom, 15);
  p.magic.visible = true;
  const lift = sm(0.25, 1.44, age);
  root.position.y = p.height + 0.22 * lift;
  root.quaternion.copy(rot(0, TAU * lift)).multiply(p.floorQ);
  root.scale.setScalar(1 - sm(0.53, 1.45, age));
  p.magic.position.copy(root.position);
  p.magic.children.forEach((spark, i) => {
    const u = cl((age - (i % 5) * 0.09) / 1.54);
    const a = i * 2.4 + u * TAU;
    const r = (0.092 + 0.04 * cos(i)) * (1 - 0.68 * lift);
    spark.position.set(r * cos(a), 0.08 * sin(i + u * 7) + 0.09 * u, r * sin(a));
    spark.scale.setScalar((0.065 + 0.023 * sin(i + u * 12)) * sin(PI * u));
    spark.material.rotation = a * 0.44;
  });
}

function stepPlush(dt) {
  for (const p of plushPool) {
    if (!p.root.visible) continue;
    if (t >= p.vanishAt) {
      vanishPlush(p, t - p.vanishAt);
      continue;
    }
    if (!p.falling) continue;
    const root = p.root;
    if (p.foldedEar) p.foldedEar.rotation.x = damp(p.foldedEar.rotation.x, 0, 16, dt);
    root.scale.lerp(unit, 1 - Math.exp(-12 * dt));
    root.quaternion.slerp(p.floorQ, 1 - Math.exp(-(p.skyDrop ? 4.2 : 10) * dt));
    if (p.skyDrop) {
      root.position.x += sin(t * 3.1 + p.driftPhase) * 0.11 * dt;
      root.position.z += cos(t * 2.6 + p.driftPhase) * 0.11 * dt;
      const clamped = within(V(root.position.x, 0, root.position.z));
      root.position.x = clamped.x;
      root.position.z = clamped.z;
    }
    p.vy -= (p.skyDrop ? 3.1 : 5.4) * dt;
    root.position.y += p.vy * dt;
    if (root.position.y <= p.height) {
      root.position.y = p.height;
      p.vy *= -0.31;
      if (p.vy < 0.15) {
        const fromSky = p.skyDrop;
        p.falling = false;
        p.skyDrop = false;
        root.quaternion.copy(p.floorQ);
        root.scale.setScalar(1);
        if (p.foldedEar) {
          p.foldedEar.rotation.x = 0;
          p.foldedEar = null;
        }
        if (fromSky) {
          alertCatsToDrop(root.position);
          if (p.dropped && !p.claimedBy) claimDroppedPlush(p);
        }
      }
    }
  }
  for (const puff of cottonPuffs) {
    if (!puff.visible) continue;
    const age = t - puff.userData.start;
    puff.visible = age < 1.1;
    puff.children.forEach((tuft, i) => {
      const r = (0.12 + 0.12 * sin(i * 4)) * (1 - Math.exp(-age * 4));
      const y = (0.56 + 0.32 * cos(i)) * age - 1.43 * age * age;
      tuft.position.set(r * sin(i * 2.4), max(puff.userData.floorY + 0.009 - puff.position.y, y), r * cos(i * 2.4));
      tuft.scale.setScalar((0.011 + 0.004 * cos(i)) * sm(1.1, 0.48, age));
    });
  }
}
