// Runs inside the simulator bundle. Advance simulated time, not wall time.
export function checkCrowdedPair() {
  // No room to spar beside the wall. All four potential playmates are about to climb.
  const positions = [[2.28, -0.113], [2.068, -0.94], [1.383, -1.241], [1.763, -0.161], [2.28, -0.527]];
  for (const c of cats) {
    const [x, z] = positions[c.id];
    c.p.set(x, 0, z);
    c.place = null;
    act(c, 'wait', 1);
  }
  const targets = [spots[1], spots[0], platforms[0], wallSteps[0]];
  targets.forEach((spot, i) => jumpUp(cats[i + 1], spot));
  doAction('spar');
  if (cats[0].partner || cats[1].reserved !== targets[0]) throw Error('failed invitation cancelled a climb');
  update(1 / 60);
  if (!cats[1].flight) throw Error('climber did not take off');
}

export function checkRoom() {
  seed = 7;
  const check = (value, message) => {
    if (!value) throw Error(message + ' at ' + t.toFixed(2));
  };
  function advance(frames) {
    for (let i = 0; i < frames; i++) {
      update(1 / 60);
      for (const c of cats) {
        pose(c, 1 / 60);
        check(Number.isFinite(c.p.x + c.p.y + c.p.z + c.head.y), 'invalid pose');
      }
    }
  }
  function until(predicate, seconds, message) {
    for (let i = 0; i < seconds * 60 && !predicate(); i++) advance(1);
    check(predicate(), message);
  }
  function visit(visitor, owner, trial) {
    const { since, timer, dir } = owner;
    const staysAsleep = () => {
      check(owner.mode === 'highNap' && owner.curl > 0.98, 'sleeper stood up');
      check(owner.since === since && owner.timer === timer, 'nap restarted');
      check(owner.p.equals(owner.place.top) && owner.dir === dir, 'sleeper turned or moved');
    };
    until(() => visitor.mode === 'peek', 25, 'no look from below');
    check(visitor.place.level === 2 && !visitor.partner && !owner.partner, 'premature challenge');
    const paws = owner.paws.map((paw) => paw.position.clone());
    const head = owner.head.y;
    advance(32);
    staysAsleep();
    check(!owner.partner && Math.abs(owner.head.y - head) < 0.01, 'reacted to a look');
    // Pick a reproducible choice at the end of the look.
    seed = trial;
    stepsTick(visitor, visitor.timer);
    if (visitor.mode !== 'reachBed') {
      check((visitor.flight?.down || visitor.mode === 'descendStep') && !owner.partner, 'visitor did not leave quietly');
      return staysAsleep;
    }
    check(visitor.partner === owner && owner.partner === visitor, 'wrong challenger');
    advance(19);
    staysAsleep();
    check(Math.abs(owner.head.y - head) < 0.01, 'responded before the paw reached the rim');
    advance(27);
    staysAsleep();
    check(owner.head.y > head + 0.045, 'no head response');
    for (const [i, paw] of owner.paws.entries()) {
      const moved = paw.position.distanceTo(paws[i]);
      check(i === 1 ? moved > 0.08 : moved < 0.01, 'wrong defending paw ' + i);
    }
    return staysAsleep;
  }
  const [cat, second] = cats;
  const { sex, pawBias, habit } = second;
  check(requested === 5 && residents() === 5, 'initial count');
  check(cats[4].place === lookout && cats[4].mode === 'highNap', 'empty lookout');
  check(new Set(shelfSpots.map((spot) => spot.shelf)).size === 1, 'extra bookcase');
  doAction('tower');
  const owner = cats[4];
  const nap = visit(cat, owner, 1350);
  check(cat.persistent, 'no second push');
  advance(65);
  nap();
  // Resolve this exchange with the double slip outcome.
  seed = 8;
  stepsTick(cat, cat.timer);
  check([cat, owner].every((c) => c.mode === 'offBalance'), 'skipped loss of balance');
  advance(33);
  check(cat.flight?.slip && owner.flight?.slip && !cat.partner && !owner.partner, 'double slip');
  check(range(cat.flight.to, owner.flight.to) > 0.65, 'overlapping landing sites');
  advance(16);
  check(cat.p.y > 0 && cat.p.y < 1.33 && cat.mode === 'air', 'skipped fall');
  check([cat, owner].every((c) => c.m.every((m) => m.elements.every(Number.isFinite))), 'invalid fall rig');
  advance(44);
  check(!cat.flight && !owner.flight && !cat.p.y && !owner.p.y, 'failed to land');

  count(1);
  until(() => passenger?.mode === 'leave', 18, 'no exit');
  count(5);
  until(() => passenger?.mode === 'enter', 5, 'no return after reversal');
  check(passenger.p.x < -3.3 && passenger.p.z === doorZ, 'wrong wall');
  until(() => residents() === 5, 5, 'arrival did not finish');
  count(1);
  until(() => cats.length === 1, 45, 'queue did not drain');
  check(!passenger && cats[0] === selected && !second.root.visible, 'stale passenger');
  doAction('wallSteps');
  until(() => cat.mode === 'climbStep' && cat.place.level === 0, 18, 'missed first shelf');
  until(() => cat.mode === 'highNap', 15, 'no shelf nap');
  advance(90);
  check(cat.place === wallSteps.at(-1) && cat.curl > 0.98, 'not curled on top');
  count(2);
  until(() => residents() === 2, 5, 'missing second cat');
  check(cats[1] === second && !second.model.material.clippingPlanes, 'bad re-entry');
  check(second.sex === sex && second.pawBias === pawBias && second.habit === habit, 'changed profile on return');
  select(second);
  doAction('wallSteps');
  visit(second, cat, 1350);
  advance(65);
  seed = 109;
  stepsTick(second, second.timer);
  advance(33);
  check(cat.flight?.slip && !second.flight, 'single slip');
  until(() => second.mode === 'highNap', 8, 'challenger did not settle');
  check(!cat.place && !cat.partner && second.place === wallSteps.at(-1), 'shelf still shared');
  select(cat);
  doAction('wallSteps');
  const keptBed = visit(cat, second, 2150);
  until(() => !cat.flight && !cat.place, 9, 'visitor still descending');
  keptBed();
  doAction('wallSteps');
  visit(cat, second, 1100);
  check(!cat.persistent && cat.mode === 'reachBed', 'expected a single reach');
  advance(60);
  keptBed();
  check(!second.partner && second.head.y < 0.1, 'sleeper did not settle back');

  for (const p of shelfProps) {
    p.state = 'falling';
    p.release = t;
  }
  advance(180);
  for (const p of shelfProps) {
    check(p.state === 'spent', 'prop still moving');
    if (p.id === 'toy') {
      check(p.reviveAt === null && p.group.visible, 'unbroken toy');
      continue;
    }
    check(p.reviveAt - t > 117 && p.reviveAt - t <= 210, 'repair time');
  }
  const broken = shelfProps.filter((p) => p.id !== 'toy').sort((a, b) => a.reviveAt - b.reviveAt);
  for (const p of broken) {
    t = p.reviveAt + 1.5;
    stepProps(1 / 60);
    check(p.magic.visible && p.debris.visible && p.debris.position.y > 0.1, 'missing magic');
  }
  t += 4.3;
  stepProps(1 / 60);
  for (const p of broken) {
    check(!p.magic.visible && !p.debris.visible && p.state === 'ready', 'incomplete repair');
    check(p.group.parent === p.spot.shelf && p.group.position.equals(p.home), 'wrong home');
  }
}
