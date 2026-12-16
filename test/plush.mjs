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
  act(c, 'wait', 60);
  act(o, 'wait', 60);
  doAction('plush', 'bunny');
  const toy = plushPool.find((p) => p.root.visible && p.kind === 'bunny');
  check(toy && !c.plush && !o.plush, 'toy was handed directly instead of falling');
  const [headPart, bodyPart] = toy.model.children;
  check(toy.root.position.y > 2.0, 'toy did not fall from the sky');
  until(() => !toy.falling);
  check(toy.root.position.y === toy.height, 'toy did not settle');
  const finder = c.plush === toy ? c : o.plush === toy ? o : null;
  check(finder, 'no cat noticed the fallen plush');
  const rival = finder === c ? o : c;
  const start = toy.root.position.clone();
  until(() => finder.mode === 'meet', 900);
  check(toy.root.position.y > 0.15 && finder.partner === rival, 'missing pickup or challenger');
  until(() => finder.mode === 'tug' && t - finder.since > 0.55, 900);
  check(range(toy.root.position, start) > 0.4, 'toy did not travel with cat');
  let stretch = 0;
  while (finder.mode === 'tug' && t < 24) {
    for (const [cat, side] of [[finder, -1], [rival, 1]]) {
      const end = toy.root.localToWorld(V(side * 0.066, 0, 0));
      check(end.distanceTo(plushGrip(cat)) < 0.015, 'missed bite in tug');
    }
    stretch = max(stretch, toy.root.scale.x);
    step();
  }
  const other = rival.plush;
  check(stretch > 1.15 && finder.mode === 'plushRecoil' && !rival.partner && !finder.partner, 'missing pull or release');
  check(toy.side === -1 && other.side === 1 && other.model === bodyPart, 'wrong torn ends');
  check(headPart.getObjectByName('stuffing').visible && bodyPart.getObjectByName('stuffing').visible, 'hidden filling');
  check(cottonPuffs.some((p) => p.visible), 'no puff at the seam');
  until(() => finder.mode !== 'plushRecoil');
  const carrier = finder.plush ? finder : rival;
  check(carrier.mode === 'carry', 'both discarded their pieces');
  const bite = carrier.plush.root.position.clone();
  until(() => carrier.plush && range(bite, carrier.plush.root.position) > 0.45);
  check(carrier.plush.root.position.distanceTo(plushGrip(carrier)) < 0.001, 'detached scrap');
  until(() => !c.plush && !o.plush && !toy.falling && !other.falling);
  check(range(toy.root.position, other.root.position) > 0.65, 'pieces stayed together');

  // A single cat can discover and carry an intact toy. Dropping another toy does not interrupt carrying.
  cats = [c];
  requested = 1;
  disconnect(c);
  c.place = null;
  c.flight = null;
  c.ground = null;
  c.p.set(0, 0, 0);
  act(c, 'wait', 60);
  doAction('plush', 'fish');
  until(() => c.mode === 'carry', 900);
  const whole = c.plush;
  check(!whole.side && whole.root.position.y > 0.12, 'missing whole fish');
  doAction('plush', 'bear');
  const bear = plushPool.find((p) => p.root.visible && p.kind === 'bear');
  check(bear && bear.falling && c.plush === whole, 'sky drop interrupted the carried toy');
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
  cats = [c, o];
  requested = 2;
  c.p.set(-0.5, 0, -0.3);
  o.p.set(0.5, 0, 0.3);
  act(c, 'wait', 60);
  act(o, 'wait', 60);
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
  until(() => cats.some((k) => k.mode === 'tug'));
  const holder = cats.find((k) => k.mode === 'tug' && k.plush);
  const rival = holder.partner, toy = holder.plush;
  select(holder);
  doAction('sleep');
  check(!rival.partner && !holder.partner && !toy.side, 'sleep command left a tug in progress');
  checkHug(holder);
  check(holder.favoritePlush === toy && !rival.favoritePlush, 'preference leaked to another cat');
  check(toy.vanishAt === Infinity, 'toy expires while asleep');
  holder.timer = t - holder.since + 0.1;
  until(() => !holder.plush);
  check(toy.falling && toy.seekAt > t && toy.vanishAt === Infinity, 'favorite lost after waking');

  // The other cat lies on the opposite side. Picking up the same kind twice
  // triggers a nap without a sleep command.
  act(holder, 'nap', 60);
  holder.quietNap = true;
  disconnect(rival);
  rival.place = null;
  rival.p.set(0.5, 0, 0.3);
  select(rival);
  rival.needs.sleep = 0.1;
  act(rival, 'wait', 60);
  doAction('plush', 'bunny');
  until(() => rival.mode === 'meet' || rival.mode === 'carry');
  doAction('pet');
  until(() => !rival.plush && plushPool.every((p) => !p.falling));
  act(rival, 'wait', 60);
  doAction('plush', 'bunny');
  until(() => rival.mode === 'carry');
  check(rival.favoritePlush === rival.plush && holder.favoritePlush === toy, 'repeated plush was not remembered');
  checkHug(rival);
  const bunny = rival.plush;
  doAction('pet');
  check(!rival.plush && bunny.falling, 'toy still attached after waking the cat');
}

export function checkFavoriteSearch() {
  const c = selected, dt = 1 / 60;
  cats = [c];
  requested = 1;
  seed = 327;
  act(c, 'wait', 60);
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
  until(() => c.plush);
  doAction('sleep');
  until(() => c.mode === 'plushNap' && c.recline > 0.99);
  const fish = c.favoritePlush;
  const away = V(fish.root.position.x > 0 ? -1.5 : 1.5, 0, fish.root.position.z > 0 ? -1.2 : 1.2);
  doAction('walk', away);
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
  const away2 = V(fish.root.position.x > 0 ? -1.4 : 1.4, 0, fish.root.position.z > 0 ? -1.1 : 1.1);
  doAction('walk', away2);
  until(() => range(c.p, fish.root.position) > 0.95);
  doAction('plush', 'fish');
  check(c.mode === 'plushSearch' && plushPool.length === 1, 'reselecting made a duplicate');
  doAction('pet');
  check(!c.plush && c.favoritePlush === fish && fish.vanishAt === Infinity, 'interruption lost the favorite');
  doAction('plush', 'fish');
  until(() => c.mode === 'plushNap');
  check(c.plush === fish, 'returned with a different toy');
  doAction('pet');
  until(() => !c.plush);
  act(c, 'wait', 60);
  doAction('plush', 'bear');
  until(() => c.plush && c.plush.kind === 'bear');
  doAction('sleep');
  until(() => c.mode === 'plushNap');
  check(c.favoritePlush.kind === 'bear' && Number.isFinite(fish.vanishAt), 'old favorite retained forever');
}

export function checkSkyDrops() {
  seed = 71;
  const check = (ok, message) => {
    if (!ok) throw Error(message + ' at ' + t.toFixed(2));
  };
  const step = () => {
    update(1 / 60);
    for (const cat of cats) pose(cat, 1 / 60);
    posePlush();
  };
  const resetPair = () => {
    for (const k of [c, o]) {
      disconnect(k);
      act(k, 'wait', 60);
    }
  };
  const until = (done, label, limit = 900) => {
    for (let i = 0; i < limit && !done(); i++) step();
    check(done(), 'timeout waiting for ' + label + ' (' + c.mode + '/' + o.mode + ')');
  };
  const [c, o] = cats;
  cats = [c, o];
  requested = 2;
  c.p.set(-0.7, 0, 0);
  o.p.set(0.7, 0, 0);
  resetPair();

  // Ball falls from above and a cat notices it spontaneously.
  doAction('ball');
  check(ball.visible && ball.position.y > 2.0 && !ballOwner, 'ball did not fall from the sky');
  until(() => ballOwner && ballOwner.mode === 'chase', 'ball chase');

  // Mouse falls from above and a cat chases it.
  resetPair();
  doAction('mouse');
  check(mouseToy.visible && ball.position.y > 2.0 && !ballOwner, 'mouse did not fall from the sky');
  until(() => ballOwner && ballOwner.mode === 'chase', 'mouse chase');

  // Spring toy falls from above and a cat walks over and punches it.
  resetPair();
  doAction('punch');
  check(visitor.visible && visitor.position.y > 2.0 && !curious, 'spring toy did not fall from the sky');
  until(() => curious && curious.mode === 'punch', 'visitor punch');

  // Food bowl lowers delicately level without tilting, and a cat eats from it.
  resetPair();
  doAction('feed');
  check(food.visible && food.position.y > 1.0 && !foodOwner, 'food did not descend from above');
  check(food.rotation.x === 0 && food.rotation.z === 0, 'food tilted while descending');
  until(() => !foodDrop.active, 'food settle');
  check(food.position.y === 0, 'food did not settle on floor');
  until(() => cats.some((k) => k.mode === 'eat'), 'food eat');

  // Milk saucer lowers delicately level without tilting, and a cat drinks from it.
  resetPair();
  doAction('milk');
  check(milk.visible && milk.position.y > 1.0 && !milkOwner, 'milk did not descend from above');
  check(milk.rotation.x === 0 && milk.rotation.z === 0, 'milk tilted while descending');
  until(() => !milkDrop.active, 'milk settle');
  check(milk.position.y === 0, 'milk did not settle on floor');
  until(() => cats.some((k) => k.mode === 'drink' && k.drinkTarget === 'milk'), 'milk drink');
}
