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
  park(komugi, 0.55, 0.2, 'wait', 6);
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
