// The cats cross at right angles. One can still be steering towards its
// meeting spot when the other starts the bout.
export function checkSparContact() {
  seed = 17;
  cats.length = 2;
  count(2, false);
  const [a, b] = cats;
  const dt = 1 / 60;
  // Transform the face surface into the striking paw's bind pose and
  // sample the same field that defines the paw pads in the body mesh.
  const face = faceSurface.geometry.attributes.position;
  function pawGap(c, side) {
    const o = c.partner, p = V();
    const paw = M().multiplyMatrices(c.root.matrixWorld, c.m[side > 0 ? 13 : 9]);
    const toPaw = paw.invert().multiply(o.root.matrixWorld).multiply(o.m[39]);
    let gap = Infinity;
    for (let i = 0; i < face.count; i++) {
      p.fromBufferAttribute(face, i).applyMatrix4(toPaw);
      if (abs(p.x - side * 0.044) < 0.04 && abs(p.y - 0.016) < 0.03 && abs(p.z - 0.137) < 0.04)
        gap = min(gap, field(p.x, p.y, p.z));
    }
    return gap;
  }
  // Measure the side silhouette of the posed torso. The neck dips behind the
  // ears, then rises to the crown, well below the broad arch of the back.
  function checkDisplay(c) {
    const p = V(), pos = c.model.geometry.attributes.position;
    const crown = V(0, 0.056, -0.011).applyMatrix4(c.m[39]).y;
    const profile = Array(5).fill(0);
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) < 0.21) continue;
      c.model.applyBoneTransform(i, p.fromBufferAttribute(pos, i));
      const band = p.z < -0.1 ? 0 : p.z < -0.02 ? 1 : p.z < 0.05 ? 2 :
        p.z < 0.095 ? 3 : p.z < 0.12 ? 4 : -1;
      if (band >= 0) profile[band] = max(profile[band], p.y);
    }
    const [rump, back, withers, shoulder, neck] = profile;
    if (!(back > crown + 0.035 && back - min(rump, withers) < 0.03 && withers > shoulder &&
          shoulder > neck && neck > crown - 0.06 && neck < crown - 0.005))
      throw Error('sparring back and neck profile ' + profile + ', crown ' + crown);
    const chin = V(0, -0.042, 0.065).applyMatrix4(c.m[50]);
    if (c.furUniforms.bristle.value < 0.9 || chin.y > c.head.y - 0.05)
      throw Error('missing raised hairs or open jaw');
    const toHead = c.m[39].clone().invert();
    for (const [i, ear] of ears.entries()) {
      const s = i ? 1 : -1;
      const tip = V(s * 0.019, 0.06, 0).applyMatrix4(ear.matrix).applyMatrix4(c.m[40 + i]).applyMatrix4(toHead);
      if (!(tip.y > 0.056 && s * tip.x > 0.065)) throw Error('ear tip should point up and out');
    }
    const mouthToHead = toHead.multiply(c.m[51]);
    // At full extension the top edge of the gum must meet the white pads.
    if (c.lead) {
      for (let i = 0; i <= palate.parameters.widthSegments; i++) {
        p.fromBufferAttribute(palate.attributes.position, i).applyMatrix4(mouthToHead);
        const y = upperLipY(abs(p.x));
        if (hypot(p.y - y, p.z - muzzleDepth(abs(p.x), y)) > 0.0004)
          throw Error('upper lip detached from muzzle');
      }
    }
    for (const tooth of hissMouth.children) {
      if (tooth.geometry.type !== 'CylinderGeometry') continue;
      const tip = V(0, -tooth.geometry.parameters.height / 2, 0).applyMatrix4(tooth.matrix).applyMatrix4(mouthToHead);
      if (!(tip.y < -0.035 && tip.z < muzzleDepth(abs(tip.x), -0.032) - 0.002))
        throw Error('canine should hang behind the upper lip');
    }
  }
  // Vary the approach distance at the crossing, then meet head-on with unequal builds.
  for (const [x, z, sizeA, sizeB] of [
    [-0.4, -0.45, 1, 1.05],
    [-0.4, -0.25, 1, 1.05],
    [0, -0.7, 0.84, 1.075],
    [0, -0.7, 1.075, 0.84],
  ]) {
    a.p.set(x, 0, 0.35);
    b.p.set(0, 0, z);
    for (const c of cats) {
      disconnect(c);
      resetSlip(c);
      c.ground = null;
      c.speed = c.actual = 0.45;
      c.size = c === a ? sizeA : sizeB;
      c.root.scale.setScalar(c.size);
      c.dir = c.heading = c.lastDir = c.root.rotation.y = c === b ? 0 : x === 0 ? PI : PI / 2;
      go(c, ahead(c.p, c.dir, 1));
    }
    if (!pair(a, 'spar', true)) throw Error('could not start sparring');
    const hits = [0, 0];
    for (let frame = 0; frame < 600 && a.partner; frame++) {
      update(dt);
      for (const c of cats) {
        pose(c, dt);
        c.root.updateMatrixWorld();
      }
      for (const c of cats) {
        const angle = c.partner && abs(ang(c.dir - yaw(c.p, c.partner.p)));
        if (c.mode === 'meet' && angle > PI / 2) throw Error('circled meeting spot');
        if (c.mode !== 'spar') continue;
        const age = t - c.since;
        if (age >= 0.75 && age - dt < 0.75) checkDisplay(c);
        const action = interaction(c, age);
        if (action.reach < 0.999) continue;
        if (angle > 0.06) throw Error('sparring cat turned away');
        const gap = pawGap(c, action.paw);
        if (!(gap < 0.004 && gap > -0.012)) throw Error(c.name + ' ' + action.kind + ' paw gap ' + gap);
        if (interaction(c, age - dt).reach < 0.999) hits[c.id]++;
      }
    }
    if (hits[0] !== 4 || hits[1] !== 3) throw Error('incomplete exchange: ' + hits);
  }
}

export function checkSnuggleContact() {
  seed = 19;
  const [a, b, third] = cats;
  cats.length = 2;
  count(2, false);
  function check(ok, message) {
    if (!ok) throw Error(message + ' at ' + t.toFixed(2));
  }
  function step(frames = 1) {
    while (frames--) {
      update(1 / 60);
      for (const c of cats) pose(c, 1 / 60);
    }
  }
  function park(c, p, dir, size, plump) {
    disconnect(c);
    resetSlip(c);
    c.place = c.flight = c.ground = null;
    c.speed = c.actual = c.curl = c.recline = c.stretch = 0;
    c.p.copy(p);
    c.dir = c.heading = c.lastDir = c.root.rotation.y = dir;
    c.size = size;
    c.root.scale.setScalar(size);
    c.plump = plump;
    c.model.geometry = modelHigh;
    c.socialCooldown = t + 20;
    act(c, 'wait', 8);
  }
  // Compare the two skinned surfaces at matching heights and positions
  // along the spine. Centre distance alone cannot show a gap in the coats.
  function checkBacks(sleeper, visitor) {
    const bands = new Map(), p = V();
    let gap = Infinity;
    for (const c of [sleeper, visitor]) {
      c.root.updateMatrixWorld();
      const pos = c.model.geometry.attributes.position;
      for (let i = 0; i < nearBody.attributes.position.count; i++) {
        c.model.applyBoneTransform(i, p.fromBufferAttribute(pos, i));
        p.applyMatrix4(c.root.matrixWorld).sub(sleeper.p);
        const z = sin(sleeper.dir) * p.x + cos(sleeper.dir) * p.z;
        const x = cos(sleeper.dir) * p.x - sin(sleeper.dir) * p.z;
        const key = Math.round(z / 0.008) * 100 + Math.round(p.y / 0.008);
        if (c === sleeper) bands.set(key, min(x, bands.get(key) ?? Infinity));
        else if (bands.has(key)) gap = min(gap, bands.get(key) - x);
      }
    }
    check(gap >= -0.008 && gap <= 0.003, 'gap between curled backs ' + gap);
    const head = sleeper.root.localToWorld(sleeper.head.clone());
    check(head.distanceTo(visitor.root.localToWorld(visitor.head.clone())) > 0.32, 'heads folded inwards');
  }

  for (const [sleeper, visitor, sleeperSize, visitorSize, dir, plump] of [
    [b, a, 1, 1, 0, null], [a, b, 1.075, 0.84, 1.2, a], [b, a, 0.84, 1.075, -1.7, a],
  ]) {
    latest = -1e9;
    const start = V(0, 0, 0.2);
    park(visitor, ahead(start, dir - PI / 2, 1.1), dir, visitorSize, +(visitor === plump));
    park(sleeper, start, dir, sleeperSize, +(sleeper === plump));
    act(sleeper, 'nap', 90);
    sleeper.sleepPlan.poses = null;
    const since = sleeper.since;
    const before = journals[visitor.id]?.friends[sleeper.id]?.snuggle || 0;
    check(seekSnuggle(visitor, sleeper), 'missing invitation');
    for (let i = 0; i < 600 && visitor.mode !== 'nap'; i++) step();
    check(visitor.snuggleWith === sleeper && sleeper.snuggleWith === visitor, 'missing sleeping pair');
    for (let i = 0; i < 180; i++) {
      const last = visitor.p.clone();
      step();
      check(range(visitor.p, last) < 0.003, 'jump while settling');
      if (i === 100 || i === 179) checkBacks(sleeper, visitor);
    }
    check(journals[visitor.id].friends[sleeper.id].snuggle === before + 1 &&
          journals[sleeper.id].friends[visitor.id].snuggle === before + 1, 'wrong snuggle count');
    check(sleeper.since === since && range(sleeper.p, start) < 0.001, 'displaced first sleeper');
    if (sleeper === a) {
      const napStart = visitor.since;
      sleeper.timer = t - sleeper.since;
      step(60);
      check(sleeper.mode === 'stretch' && visitor.mode === 'nap' && visitor.since === napStart,
        'both cats woke together');
      check(!visitor.sleepPlan.snug && !visitor.snuggleWith && !sleeper.snuggleWith, 'stuck after waking');
      continue;
    }
    select(visitor);
    doAction('call');
    step(30);
    check(!visitor.snuggleWith && !sleeper.snuggleWith && !visitor.sleepPlan, 'recall left pair attached');
    check(sleeper.mode === 'nap' && sleeper.since === since, 'woke the other cat');
  }

  // An invitation during a manual pre-nap turn needs the final heading.
  latest = -1e9;
  park(a, V(-0.95, 0, 0.2), 0, 1, 0);
  park(b, V(0, 0, 0.2), 0, 1, 0);
  b.habit = { ...b.habit, sprawl: 0, bellyUp: 0 };
  select(b);
  doAction('sleep');
  check(b.mode === 'napCircle' && seekSnuggle(a, b), 'missing invitation during turn');
  for (let i = 0; i < 900 && !a.sleepPlan?.snug; i++) {
    step();
    check(b.mode !== 'napCircle' || !a.snuggleWith, 'settled before the turn finished');
  }
  check(a.sleepPlan?.snug, 'did not begin settling');
  // Waking before contact should interrupt the movement immediately.
  step(12);
  act(b, 'stretch');
  step(2);
  check(!a.sleepPlan.snug && !a.snuggleWith && !b.snuggleWith, 'interrupted snuggle still active');

  // An occupied flank still allows an ordinary nap on another side.
  cats.push(third);
  count(3, false);
  latest = -1e9;
  park(a, V(1, 0, 0.2), 0, 1, 0);
  park(b, V(0, 0, 0.2), 0, 1, 0);
  park(third, V(-0.34, 0, 0.2), 0, 1, 0);
  act(b, 'nap', 90);
  check(seekSnuggle(a, b) && !a.flock.back && a.goal.x > 0, 'chosen flank occupied by a third cat');
}

// Runs inside the simulator bundle: pairwise cat affinity, bonded snuggling,
// rival sparring, and aloof/solitary cat independence.
export function checkSocialAffinity() {
  seed = 19;
  latest = -1e9;
  const check = (ok, message) => {
    if (!ok) throw Error(message + ' at ' + t.toFixed(2));
  };
  function advance(seconds) {
    for (let i = 0; i < seconds * 60; i++) {
      update(1 / 60);
      for (const c of cats) pose(c, 1 / 60);
    }
  }
  function until(predicate, seconds, message) {
    for (let i = 0; i < seconds * 60 && !predicate(); i++) advance(1 / 60);
    check(predicate(), message);
  }

  // 1. Pairwise affinity symmetry, presets, and aloof profile check.
  resetAffinities();
  for (let i = 0; i < profiles.length; i++) {
    check(profiles[i].catInterest >= 0 && profiles[i].catInterest <= 1, 'invalid catInterest for ' + profiles[i].name);
    for (let j = i + 1; j < profiles.length; j++) {
      const ab = catAffinity(i, j);
      const ba = catAffinity(j, i);
      check(ab === ba && ab >= -1 && ab <= 1, 'asymmetric or out-of-range affinity');
    }
  }
  const [komugi, suzu, kuro, yuki, azuki] = cats;
  check(isBonded(komugi, suzu), 'komugi and suzu should be bonded');
  check(isRival(komugi, kuro), 'komugi and kuro should be rivals');
  check(isAloof(yuki), 'yuki should be aloof');
  check(!isAloof(komugi) && !isAloof(suzu), 'komugi and suzu should not be aloof');

  // Helper to place cats cleanly on the floor.
  function park(c, x, z, mode = 'wait', duration = 60) {
    disconnect(c);
    c.place = null;
    c.flight = null;
    c.p.set(x, 0, z);
    c.dir = c.heading = 0;
    c.socialCooldown = 0;
    act(c, mode, duration);
  }

  // 2. Bonded friends snuggle up next to each other and refuse autonomous sparring.
  park(komugi, -0.9, 0.2, 'wait', 6);
  park(suzu, 0.2, 0.2, 'wait', 6);
  park(kuro, 2.0, -1.6, 'nap', 90);
  park(yuki, -2.0, -1.6, 'nap', 90);
  park(azuki, 2.0, 1.0, 'nap', 90);
  check(!pair(komugi, 'spar', false), 'bonded pair should not autonomously spar');
  park(suzu, 0.2, 0.2, 'nap', 90);
  check(seekSnuggle(komugi, suzu), 'bonded cat did not start snuggling');
  check(socialLabel(komugi) === 'すずのそばへ', 'wrong snuggle approach label');
  until(() => komugi.snuggleWith === suzu && SNUGGLE_ACTIVE_MODES.has(komugi.mode), 15, 'never arrived to snuggle');
  check(range(komugi.p, suzu.p) < 0.72, 'snuggled too far from friend');
  check(socialLabel(komugi) === 'すずと寄り添っています', 'wrong snuggle resting label');

  // 3. Incompatible rivals raise alert and quickly spar or chase when close, and refuse autonomous grooming.
  park(komugi, -0.35, 0.3, 'wait', 6);
  park(kuro, 0.35, 0.3, 'wait', 6);
  park(suzu, -2.1, 1.5, 'nap', 90);
  park(yuki, -2.1, -1.5, 'nap', 90);
  park(azuki, 2.0, 1.0, 'nap', 90);
  check(!pair(komugi, 'groom', false), 'rivals should not autonomously groom');
  advance(0.6);
  check(komugi.stance === 'cat' && komugi.catAlert > 0.35, 'rival did not trigger alert stance');
  until(
    () =>
      (komugi.partner === kuro && ['spar', 'pursue', 'flee', 'meet'].includes(komugi.mode)) ||
      (kuro.partner === komugi && ['spar', 'pursue', 'flee', 'meet'].includes(kuro.mode)),
    10,
    'rivals did not quickly spar or chase when close',
  );

  // 4. Aloof cat ignores nearby cats, does not track them with gaze, refuses autonomous pairing,
  //    can calmly drift away to a quieter spot, yet still obeys explicit user pairing commands.
  park(yuki, 0.0, 0.2, 'wait', 6);
  // Keep the reference cat still. Otherwise she can follow Suzu's nap
  // invitation in the same direction as Yuki's retreat.
  park(komugi, 0.55, 0.2, 'wait', 20);
  park(suzu, -2.1, 1.5, 'nap', 90);
  park(kuro, 2.0, -1.5, 'nap', 90);
  park(azuki, -2.1, -1.5, 'nap', 90);
  check(!pair(yuki, 'groom', false) && !pair(yuki, 'spar', false), 'aloof cat initiated autonomous pair');
  check(!pair(komugi, 'groom', false), 'other cat autonomously paired with aloof cat');
  komugi.actual = 1.2;
  komugi.dir = 0;
  check(findCrossingTarget(yuki) === null, 'aloof cat tracked another cat with gaze');
  advance(0.5);
  check(yuki.stance !== 'cat', 'aloof cat entered cat stance on proximity');
  const startDist = range(yuki.p, komugi.p);
  // She can already have chosen to move away during the proximity check.
  // A second seek would reject the trip in progress.
  check(yuki.flock?.kind === 'avoid' || seekAloneSpot(yuki), 'aloof cat could not pick a quiet spot');
  check(socialLabel(yuki) === 'ひとりの場所へ', 'wrong avoid label');
  until(() => !yuki.flock, 15, 'aloof cat never reached quiet spot');
  check(range(yuki.p, komugi.p) > startDist + 0.5, 'aloof cat did not move away from nearby cat');

  // Explicit user command still works even for an aloof cat.
  park(yuki, -0.3, 0.2, 'wait', 20);
  park(komugi, 0.3, 0.2, 'wait', 20);
  check(pair(yuki, 'groom', true), 'manual pair command failed for aloof cat');

  // 5. Bonded friends happily share one food bowl together.
  park(komugi, -0.2, 0.2, 'wait', 6);
  park(suzu, 0.5, 0.3, 'wait', 6);
  park(kuro, 2.0, -1.6, 'nap', 90);
  park(yuki, -2.1, -1.5, 'nap', 90);
  park(azuki, 2.0, 1.1, 'nap', 90);
  snack(komugi);
  food.position.set(0.0, 0, 0.2);
  go(komugi, food.position, 'snack');
  socialScanAt = -1;
  updateFoodFlock();
  check(suzu.flock?.kind === 'foodShare', 'bonded friend did not join to share the treat');
  until(() => komugi.mode === 'eat' && suzu.mode === 'eat', 10, 'bonded pair never ate together');
  check(socialLabel(komugi) === 'すずと仲良くもぐもぐ', 'wrong shared eating label');
  check(range(komugi.p, suzu.p) > 0.3, 'co-eaters overlapped at the bowl');
  until(() => !food.visible, 8, 'shared treat was never finished');

  // 6. Incompatible rivals contest the food bowl and the winner eats the rest.
  park(komugi, -0.2, 0.2, 'wait', 6);
  park(kuro, 0.55, 0.25, 'wait', 6);
  park(suzu, -2.1, 1.5, 'nap', 90);
  park(yuki, -2.1, -1.5, 'nap', 90);
  park(azuki, 2.0, 1.1, 'nap', 90);
  snack(komugi);
  food.position.set(0.0, 0, 0.2);
  go(komugi, food.position, 'snack');
  socialScanAt = -1;
  updateFoodFlock();
  check(kuro.flock?.kind === 'foodFight', 'rival did not move to contest the treat');
  until(
    () => (komugi.foodFight && kuro.foodFight) || (foodOwner === kuro && ['snack', 'eat'].includes(kuro.mode)),
    10,
    'rival never contested or stole the treat',
  );
  if (komugi.foodFight) {
    check(socialLabel(komugi) === 'くろとおやつを取り合い！', 'wrong food-fight label');
    check(food.visible && foodLeft > 0.05, 'food vanished during treat fight');
    until(() => !komugi.foodFight && !kuro.foodFight, 10, 'food fight did not resolve');
    check(foodOwner === komugi || foodOwner === kuro, 'no winner claimed the treat');
  }
  until(() => !food.visible, 15, 'contested treat was never finished');
}
