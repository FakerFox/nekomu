// Run with the private simulation clock and the real head transforms.
export function checkPlush() {
  const check = (ok, message) => {
    if (!ok) throw Error(message + ' at ' + t.toFixed(2));
  };
  const step = () => {
    update(1 / 60);
    for (const cat of cats) pose(cat, 1 / 60);
    posePlush();
    for (const p of plushPool) {
      if (!p.root.visible) continue;
      check(p.root.position.y >= p.height - 0.001, 'plush below the floor');
      check(p.root.quaternion.toArray().every(Number.isFinite), 'invalid plush orientation');
    }
  };
  const until = (done, limit = 600) => {
    for (let i = 0; i < limit && !done(); i++) step();
    check(done(), 'timeout in ' + selected.mode);
  };
  const [c, o] = cats;
  seed = 93;
  cats = [c, o];
  requested = 2;
  c.p.set(0, 0, -0.6);
  c.dir = c.heading = 0;
  o.p.set(0, 0, 1.35);
  o.dir = o.heading = PI;
  act(o, 'wait', 60);
  doAction('plush', 'bunny');
  const toy = c.plush;
  const [headPart, bodyPart] = toy.model.children;
  check(toy.root.position.y > 0.4, 'toy did not fall from above');
  until(() => !toy.falling);
  check(toy.root.position.y === toy.height, 'toy did not settle');
  const start = toy.root.position.clone();
  until(() => c.mode === 'meet');
  check(toy.root.position.y > 0.15 && c.partner === o, 'missing pickup or challenger');
  until(() => c.mode === 'tug' && t - c.since > 0.55);
  check(range(toy.root.position, start) > 0.55, 'toy did not travel with cat');
  let stretch = 0;
  while (c.mode === 'tug' && t < 14) {
    for (const [cat, side] of [[c, -1], [o, 1]]) {
      const end = toy.root.localToWorld(V(side * 0.066, 0, 0));
      check(end.distanceTo(plushGrip(cat)) < 0.015, 'missed bite in tug');
    }
    stretch = max(stretch, toy.root.scale.x);
    step();
  }
  const other = o.plush;
  check(stretch > 1.15 && c.mode === 'plushRecoil' && !o.partner && !c.partner, 'missing pull or release');
  check(toy.side === -1 && other.side === 1 && other.model === bodyPart, 'wrong torn ends');
  check(headPart.getObjectByName('stuffing').visible && bodyPart.getObjectByName('stuffing').visible, 'hidden filling');
  check(cottonPuffs.some((p) => p.visible), 'no puff at the seam');
  until(() => c.mode !== 'plushRecoil');
  const carrier = c.plush ? c : o;
  check(carrier.mode === 'carry', 'both discarded their pieces');
  const bite = carrier.plush.root.position.clone();
  until(() => carrier.plush && range(bite, carrier.plush.root.position) > 0.45);
  check(carrier.plush.root.position.distanceTo(plushGrip(carrier)) < 0.001, 'detached scrap');
  until(() => !c.plush && !o.plush && !toy.falling && !other.falling);
  check(range(toy.root.position, other.root.position) > 0.65, 'pieces stayed together');

  // A single cat can carry an intact toy. Changing commands drops it.
  cats = [c];
  requested = 1;
  doAction('plush', 'fish');
  until(() => c.mode === 'carry');
  const whole = c.plush;
  check(!whole.side && whole.root.position.y > 0.12, 'missing whole fish');
  doAction('plush', 'bear');
  check(!c.plush.side && whole.falling && whole !== c.plush, 'replacing a toy lost the previous one');
  doAction('pet');
  until(() => plushPool.every((p) => !p.falling));
  check(!c.plush && plushPool.every((p) => Number.isFinite(p.vanishAt)), 'interruption left a permanent toy');
  for (const p of [...plushPool].sort((a, b) => a.vanishAt - b.vanishAt)) {
    t = p.vanishAt + 0.9;
    stepPlush(1 / 60);
    check(p.magic.visible && p.root.scale.x < 1 && p.root.position.y > p.height, 'no magic');
  }
  t += 2;
  stepPlush(1 / 60);
  check(plushPool.every((p) => !p.root.visible && !p.shadow.visible && !p.magic.visible), 'left a toy or effect');
}

export function checkPlushNap() {
  seed = 51;
  const [c, o] = cats;
  const check = (ok, message) => {
    if (!ok) throw Error(message + ' at ' + t.toFixed(2));
  };
  function until(done) {
    for (let i = 0; i < 900 && !done(); i++) {
      update(1 / 60);
      for (const k of cats) pose(k, 1 / 60);
      posePlush();
    }
    check(done(), 'timeout in ' + selected.mode);
  }
  function checkHug(k) {
    until(() => k.mode === 'plushNap' && k.recline > 0.99);
    check(k.eyeOpen < 0.05 && !k.partner, 'not sound asleep');
    const center = k.root.worldToLocal(k.plush.root.position.clone());
    const paws = [-1, 1].map((s, i) => V(s * 0.044, 0.019, 0.127).applyMatrix4(k.m[9 + i * 4]));
    check(paws.every((paw) => paw.distanceTo(center) < 0.062), 'toy out of reach');
    check((paws[0].y - center.y) * (paws[1].y - center.y) < 0, 'both paws on same side of toy');
  }
  doAction('plush', 'bear');
  until(() => c.mode === 'tug');
  const rival = c.partner, toy = c.plush;
  doAction('sleep');
  check(!rival.partner && !c.partner && !toy.side, 'sleep command left a tug in progress');
  checkHug(c);
  check(c.favoritePlush === toy && !o.favoritePlush, 'preference leaked to another cat');
  check(toy.vanishAt === Infinity, 'toy expires while asleep');
  c.timer = t - c.since + 0.1;
  until(() => !c.plush);
  check(toy.falling && toy.seekAt > t && toy.vanishAt === Infinity, 'favorite lost after waking');

  // The other cat lies on the opposite side. A repeated gift should
  // trigger a nap without a sleep command, even with a rival nearby.
  act(c, 'wait', 60);
  select(o);
  o.needs.sleep = 0.1;
  doAction('plush', 'bunny');
  until(() => o.mode === 'meet');
  doAction('plush', 'bunny');
  until(() => o.mode === 'carry');
  check(o.favoritePlush === o.plush && c.favoritePlush === toy, 'repeated gift was not remembered');
  checkHug(o);
  const bunny = o.plush;
  doAction('pet');
  check(!o.plush && bunny.falling, 'toy still attached after waking the cat');
}

export function checkFavoriteSearch() {
  const c = selected, dt = 1 / 60;
  cats = [c];
  requested = 1;
  seed = 327;
  const check = (ok, message) => {
    if (!ok) throw Error(message + ' at ' + t.toFixed(2));
  };
  function until(done, seconds = 12) {
    for (let n = 0; n < seconds * 60 && !done(); n++) {
      update(dt);
      pose(c, dt);
      posePlush();
    }
    check(done(), 'timeout in ' + c.mode);
  }
  doAction('plush', 'fish');
  doAction('sleep');
  until(() => c.mode === 'plushNap' && c.recline > 0.99);
  const fish = c.favoritePlush;
  doAction('walk', V(-1.3, 0, -0.45));
  until(() => range(c.p, fish.root.position) > 1.1);
  const floor = fish.root.position.clone();
  act(c, 'wait', 39);
  until(() => c.mode === 'plushSearch', 41);
  check(fish.root.visible && fish.root.position.equals(floor), 'lost or moved the favorite');
  until(() => c.mode === 'plushPick');
  check(range(c.p, floor) < 0.31 && fish.root.position.equals(floor), 'missed the pickup point');
  until(() => c.mode === 'carry');
  check(c.plush === fish && fish.root.position.y > 0.15, 'failed to recover the same fish');

  // A command can interrupt a search. The heart always points back to
  // the existing toy until a different one takes its place.
  doAction('walk', V(1.25, 0, -0.7));
  until(() => range(c.p, fish.root.position) > 0.95);
  doAction('plush', 'fish');
  check(c.mode === 'plushSearch' && plushPool.length === 1, 'reselecting made a duplicate');
  doAction('pet');
  check(!c.plush && c.favoritePlush === fish && fish.vanishAt === Infinity, 'interruption lost the favorite');
  doAction('plush', 'fish');
  until(() => c.mode === 'plushNap');
  check(c.plush === fish, 'returned with a different toy');
  doAction('plush', 'bear');
  doAction('sleep');
  until(() => c.mode === 'plushNap');
  check(c.favoritePlush.kind === 'bear' && Number.isFinite(fish.vanishAt), 'old favorite retained forever');
}
