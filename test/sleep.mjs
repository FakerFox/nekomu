// Runs in the offline rig with the real command handler, gait and poses.
export function checkSleep() {
  seed = 7;
  cats.length = 1;
  count(1);
  const c = cats[0];
  const check = (ok, message) => {
    if (!ok) throw Error(message + ' at ' + t.toFixed(2) + ' (' + c.mode + ')');
  };
  function advance(frames) {
    for (let i = 0; i < frames; i++) {
      update(1 / 60);
      pose(c, 1 / 60);
      check(c.m.every((m) => m.elements.every(Number.isFinite)), 'invalid sleep pose');
    }
  }
  function until(done) {
    for (let i = 0; i < 600 && !done(); i++) advance(1);
    check(done(), 'sleep transition stalled');
  }

  const start = c.p.clone(), dir = c.dir;
  doAction('sleep');
  const since = c.since;
  let excursion = 0;
  const stepped = new Set();
  for (let i = 0; i < 6 * 60 && c.mode === 'napCircle'; i++) {
    advance(1);
    if (i === 40) {
      doAction('sleep');
      check(c.since === since, 'repeat command restarted the turn');
    }
    excursion = max(excursion, range(c.p, start));
    for (const [k, foot] of c.ground.entries()) {
      if (!foot.air) continue;
      check(!c.ground[k ^ 1].air, 'lost both supporting paws');
      stepped.add(k);
    }
  }
  check(c.mode === 'nap' && abs(c.dir - dir) >= TAU && stepped.size === 4, 'missing turn or steps');
  check(excursion > 0.18 && excursion < 0.33 && range(c.p, start) < 0.16, 'left the sleeping spot');
  advance(75);
  doAction('sleep');
  check(c.mode === 'nap' && c.curl > 0.95, 'sleep command woke the curled cat');
  doAction('walk', V(1, 0, 0));
  advance(60);
  doAction('sleep');
  advance(40);
  doAction('wash');
  advance(180);
  check(c.mode === 'wash' && c.curl < 0.01, 'interrupted turn forced a nap');

  // A newer sleep command during entry supersedes a queued exit.
  const den = dens[0];
  c.p.copy(den.base);
  doAction('box', den);
  until(() => c.mode === 'boxin');
  doAction('walk', V());
  doAction('sleep');
  until(() => c.mode === 'boxsleep');
  doAction('sleep');
  advance(75);
  check(c.curl > 0.95 && den.owner === c && range(c.p, den.center) < 0.01, 'left the box');
  doAction('walk', V());
  until(() => !c.den);
  check(!den.owner && c.mode === 'walk', 'box exit did not release the reservation');

  // Keep the occupied surface until waking or receiving a different command.
  for (const spot of [spots[0], bedSpot, shelfSpots[0]]) {
    c.p.copy(spot.top);
    c.place = spot;
    act(c, spot === bedSpot ? 'bedrest' : 'perch', 2);
    doAction('sleep');
    advance(90);
    check(c.place === spot && c.p.equals(spot.top) && c.curl > 0.95 && !available(spot), 'left the perch');
    if (spot === spots[0]) c.timer = t - c.since;
    else doAction('walk', V());
    until(() => !c.place && !c.flight);
    check(available(spot) && c.p.y === 0 && !c.queue, 'failed to return to the floor');
    if (spot !== spots[0]) check(c.mode === 'walk', 'lost command during descent');
  }
}
