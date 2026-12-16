// Cats and the weather outside (R20, R21). Cats bask in the patch of sun
// that falls through the window and get up to follow it as it moves; on
// cold days and nights they keep away from the chilly glass and curl up
// tighter. Only autonomous choices change; buttons still do what they say.
const climate = { off: false };
const pane = { left: -2.58, right: 0.58, bottom: 0.134, top: 2.46, z: -2.84 };
const sunRay = V();

// How cold the room feels, from 0 (a warm summer day) to 1 (a winter night
// in the rain). Sunlight through the window is handled separately.
function coldNow() {
  const o = outside,
    winter = 0.5 + 0.5 * cos((TAU * ((o.day ?? 0) - 20)) / 365);
  return cl(0.12 + 0.36 * winter + 0.25 * (1 - o.daylight) + 0.2 * o.rain + 0.08 * o.cloud);
}
// Does sunlight through the window reach this floor point? Furniture is
// ignored; the floor bounds already keep cats off the sofa.
function sunny(p, height = 0.05) {
  if (outside.patchLight < 0.25) return false;
  const d = skyDir(outside.sunEl, outside.sunAz, sunRay);
  if (d.y < 0.04 || d.z > -0.05) return false;
  const k = (pane.z - p.z) / d.z,
    x = p.x + d.x * k,
    y = height + d.y * k;
  return x > pane.left + 0.06 && x < pane.right - 0.06 && y > pane.bottom + 0.05 && y < pane.top - 0.05;
}
// The chill a cat feels close to the glass, softened by direct sun.
function windowChill(p) {
  const across = max(pane.left - p.x, p.x - pane.right, 0),
    near = sm(1.5, 0.4, p.z - pane.z) * sm(1.1, 0.3, across);
  return coldNow() * near * (sunny(p) ? 0.25 : 1);
}
// How much the sun patch draws cats right now.
function sunAppeal() {
  return outside.patchLight * sm(0.15, 0.5, coldNow());
}
// The nearest free floor point inside the patch of sunlight.
function findSunSpot(c) {
  const d = skyDir(outside.sunEl, outside.sunAz, sunRay);
  if (d.y < 0.06 || d.z > -0.1) return null;
  let best = null,
    bestDist = 1e9;
  for (let i = 0; i < 30; i++) {
    const wx = mix(pane.left + 0.25, pane.right - 0.25, ((i % 6) + 0.5) / 6),
      wy = mix(pane.bottom + 0.25, pane.top - 0.25, (Math.floor(i / 6) + 0.5) / 5),
      k = (wy - 0.05) / d.y,
      q = V(wx - d.x * k, 0, pane.z - d.z * k);
    if (!valid(q) || !sunny(q) || !clear(q, 0.45, c)) continue;
    const dist = range(c.p, q);
    if (dist < bestDist) {
      bestDist = dist;
      best = q;
    }
  }
  return best;
}
function canChoose(c) {
  return !climate.off && autonomousAllowed(c) && !c.place && !c.flight && !c.partner && !c.den;
}
// Walk to the sun, or lie down at once if already standing in it.
function seekSun(c, chance) {
  if (!canChoose(c)) return false;
  const appeal = sunAppeal();
  if (appeal < 0.2 || rand() > appeal * chance) return false;
  if (sunny(c.p)) {
    bask(c);
    return true;
  }
  const q = findSunSpot(c);
  if (!q) return false;
  go(c, q);
  c.toSun = true;
  return true;
}
// Stretch out in the warmth; belly up for the lucky ones.
function bask(c) {
  c.toSun = false;
  c.basking = true;
  c.shade = 0;
  if (rand() < 0.5 && clear(c.p, 0.52, c)) act(c, 'roll');
  else if (rand() < 0.3) act(c, 'loaf', rn(20, 40));
  else act(c, 'nap', rn(30, 70));
}
// Before lying down by the cold glass, move somewhere snugger.
function avoidChill(c) {
  if (!canChoose(c) || windowChill(c.p) < 0.3 || rand() > 0.8) return false;
  if (coldNow() > 0.6 && rand() < 0.4) {
    if (available(bedSpot) && visitBed(c)) return true;
    if (dens.some((d) => !d.owner) && seekBox(c)) return true;
  }
  for (let i = 0; i < 8; i++) {
    const q = V(c.p.x + rn(-0.7, 0.7), 0, rn(-0.6, 1.5));
    if (!valid(q) || windowChill(q) > 0.15 || !clear(q, 0.45, c)) continue;
    go(c, q);
    c.warmSeek = true;
    return true;
  }
  return false;
}
// Odds of lying belly up, scaled for warmth: rare in the cold, likely in sun.
function rollOdds(c) {
  if (climate.off) return c.habit.roll;
  if (sunny(c.p)) return min(0.9, c.habit.roll + 0.25);
  return c.habit.roll * (1 - 0.75 * sm(0.45, 0.9, coldNow()));
}
// Hooks from behavior.js.
function climateRelax(c) {
  if (climate.off) return false;
  if (c.toSun) {
    c.toSun = false;
    if (sunny(c.p) && autonomousAllowed(c)) {
      bask(c);
      return true;
    }
  }
  if (c.creep) {
    c.creep = false;
    hear(c, windowPoint, 2);
    act(c, 'sniff', rn(1.5, 2.5));
    return true;
  }
  if (c.warmSeek) {
    c.warmSeek = false;
    if (autonomousAllowed(c)) {
      settleDown(c, true);
      return true;
    }
  }
  return false;
}
function climateNext(c) {
  if (climate.off) return false;
  if (thunderNext(c)) return true;
  if (c.followSun) {
    c.followSun = false;
    if (seekSun(c, 4)) return true;
  }
  return seekSun(c, 0.15);
}
function climateTick(c, dt) {
  if (climate.off) return;
  thunderTick(c, dt);
  // A command from the player overrides any plan made for the weather.
  if (!autonomousAllowed(c)) c.toSun = c.warmSeek = c.basking = false;
  const resting = c.mode === 'nap' || c.mode === 'roll' || c.mode === 'loaf';
  if (c.toSun && c.mode !== 'walk') c.toSun = false;
  if (c.warmSeek && c.mode !== 'walk') c.warmSeek = false;
  if (c.basking && !resting) c.basking = false;
  if (!c.basking) return;
  // The patch has crept away: get up, stretch and follow it.
  c.shade = sunny(c.p) ? 0 : c.shade + dt;
  if (c.shade > 6 && t - c.since > 8 && autonomousAllowed(c)) {
    c.basking = false;
    c.followSun = true;
    act(c, 'stretch', rn(4.4, 5.1));
  }
}
function climateLabel(c) {
  if (climate.off) return null;
  const m = c.mode;
  if (m === 'startle') return 'ビクッ！';
  if (m === 'flee' && c.scared) return '雷が怖くて逃げています';
  if (m === 'boxwalk' && c.scared) return '箱に逃げ込みます';
  if (m === 'hide') return '物陰で様子をうかがっています';
  if (m === 'walk' && c.creep) return 'そろりそろり';
  if (m === 'walk' && c.toSun) return '日なたへ向かっています';
  if (m === 'walk' && c.warmSeek) return '窓際は寒いみたい';
  if (c.basking) return m === 'roll' ? '日なたでごろごろ' : m === 'loaf' ? '日なたで香箱座り' : '日なたでお昼寝';
  if (m === 'nap' && coldNow() > 0.7 && !c.place && autonomousAllowed(c)) return '寒くて丸まっています';
  return null;
}

// Thunder (R22). Cats differ: some only turn an ear, others flinch, crouch
// with ears flat and bolt for cover, then creep back out low and slow once
// it has been quiet for a while. The flash alone only draws a glance; the
// bang is what sends them running. Repeated storms make the timid more
// jumpy and the bold more blasé.
const windowPoint = V(-1, 0.6, -2.7);
function boldness(c) {
  if (c.boldness === undefined) {
    const h = sin((c.id + 3) * 91.17 + 4.3) * 43758.5453,
      habit = c.habit === laidBack ? 0.2 : c.habit === sleepy ? 0.15 : c.habit === lively ? -0.12 : 0;
    c.boldness = cl(0.25 + 0.55 * (h - Math.floor(h)) + habit, 0.1, 0.95);
    c.thunderSense = 1;
  }
  return c.boldness;
}
const restingModes = ['nap', 'roll', 'loaf', 'listen', 'sideSit', 'highNap', 'bedrest', 'boxsleep'];
function canBolt(c) {
  return autonomousAllowed(c) && !c.place && !c.flight && !c.den && c !== passenger && !tucked(c);
}
// Somewhere away from the window: a free box, or the far side of the room.
function hidingPlace(c) {
  const box = dens.filter((d) => !d.owner).sort((a, b) => range(c.p, a.base) - range(c.p, b.base))[0];
  if (box && range(c.p, box.base) < 3 && rand() < 0.6) return box;
  const corners = [V(-2.2, 0, 1.75), V(2.1, 0, 1.6), V(-2.2, 0, -0.4), V(2.1, 0, 0.2), V(-0.9, 0, 1.75)];
  let best = null,
    score = -1e9;
  for (const q of corners) {
    within(q);
    const s = range(q, windowPoint) - 0.6 * range(c.p, q) + (clear(q, 0.4, c) ? 0 : -3);
    if (s > score) {
      score = s;
      best = q;
    }
  }
  return best;
}
function startle(c, strength) {
  c.flinchAt = t;
  c.fear = max(c.fear || 0, strength);
  if (!canBolt(c)) return;
  disconnect(c);
  c.speed = 0;
  act(c, 'startle', rn(0.7, 1.3));
}
function bolt(c) {
  const spot = hidingPlace(c);
  c.scared = true;
  if (spot && !spot.isVector3 && seekBox(c, spot)) return;
  go(c, spot || choose(c, 1.6, c.dir + PI), 'flee');
}
function hearThunder(loud) {
  if (climate.off) return;
  for (const c of cats) {
    if (c.id >= residents()) continue;
    const brave = boldness(c),
      asleep = restingModes.includes(c.mode),
      r = loud * c.thunderSense * (1.25 - brave) * (asleep ? 0.5 : 1) + rand() * 0.25 - 0.1;
    // Already hiding: flinch where it is and stay put a while longer.
    if (c.mode === 'hide' && r >= 0.25) {
      c.flinchAt = t;
      c.timer = max(c.timer, t - c.since + mix(8, 30, cl(r)) * (1.3 - brave));
      continue;
    }
    // Still wary from the last clap: only something louder makes it jump.
    const wary = t - (c.startledAt ?? -1e9) < 20;
    if (r < 0.25 || (wary && r < 0.7)) {
      // An ear and a glance toward the window, if awake at all.
      if (!asleep) hear(c, windowPoint, 1.6);
      c.thunderSense = max(0.6, c.thunderSense - 0.02);
      continue;
    }
    c.hideFor = max(c.hideFor || 0, mix(10, 55, cl(r)) * (1.3 - brave));
    c.boltAfter = r >= 0.6 && c.mode !== 'boxsleep';
    c.startledAt = t;
    startle(c, cl(r + 0.2));
    c.thunderSense = cl(c.thunderSense + (r > 0.6 ? 0.06 : -0.02), 0.6, 1.4);
  }
}
function seeLightning() {
  if (climate.off) return;
  for (const c of cats)
    if (c.id < residents() && !restingModes.includes(c.mode) && rand() < 0.5) hear(c, windowPoint, 0.9);
}
thunderHooks.push(hearThunder);
lightningHooks.push(seeLightning);
// After the startle: run, or settle back with a wary look.
function thunderNext(c) {
  if (c.mode !== 'startle') return false;
  if (c.boltAfter && canBolt(c)) {
    c.boltAfter = false;
    bolt(c);
  } else {
    hear(c, windowPoint, 2.5);
    act(c, 'wait', rn(1.5, 3));
  }
  return true;
}
// Reached cover: crouch there until it has been quiet for a while.
function thunderArrive(c) {
  if (!c.scared) return false;
  c.scared = false;
  act(c, 'hide', c.hideFor || 20);
  c.hideFor = 0;
  return true;
}
function thunderTick(c, dt) {
  const m = c.mode;
  const goal = m === 'startle' ? 1 : m === 'hide' ? 0.85 : c.creep ? 0.5 : c.scared ? 0.9 : 0;
  c.fear = goal >= (c.fear || 0) ? goal : max(goal, (c.fear || 0) - dt * 0.35);
  if (c.creep && m !== 'walk') c.creep = false;
  if (c.scared && m !== 'flee' && m !== 'boxwalk' && m !== 'boxin' && m !== 'startle') c.scared = false;
  if (m === 'hide') {
    c.heading = yaw(c.p, windowPoint);
    if (t - c.since > c.timer && autonomousAllowed(c)) {
      // Creep back out, low and slow, stopping to look around.
      go(c, choose(c, rn(0.7, 1.5), yaw(c.p, V(0, 0, 0)) + rn(-0.8, 0.8)));
      c.creep = true;
    }
  }
}
Object.assign(labels, { startle: 'ビクッ！', hide: '物陰で様子をうかがっています' });
