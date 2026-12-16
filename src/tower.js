// Each landing reserves a particular step. Keep the room-facing edge
// clear so a cat can jump down without crossing any of the other steps.
function steps(points, floorX) {
  const route = [];
  for (const [level, top] of points.entries()) {
    route.push({ route, level, top, base: V(floorX(level), 0, top.z) });
  }
  return route;
}
const tower = group(room, 2.86, 0, 0.32);
const platforms = steps([
  V(2.75, 0.45, 0.91),
  V(3.02, 0.89, 0.58),
  V(2.76, 1.33, 0.16),
  V(2.83, 1.49, -0.31),
], (i) => i ? 1.67 : 1.79);
const lookout = platforms.at(-1);
function buildTower() {
  const rope = texture(128, (ctx) => {
    ctx.fillStyle = '#efcd9c';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 128; i += 8) {
      ctx.fillStyle = '#aa774a';
      ctx.fillRect(0, i, 128, 2);
      ctx.fillStyle = '#ffe4b6';
      ctx.fillRect(0, i + 2, 128, 2);
    }
  });
  rope.repeat.set(1, 4);
  const sisal = mat(0xfff5e4, { map: rope, bumpMap: rope, bumpScale: 0.003 });
  ao(tower, 0, 0, 1.06, 1.95, 0.73);
  box(tower, wood, 0, 0.028, 0, 0.61, 0.056, 1.47, 0.02);
  for (const spot of platforms) {
    const { x, y, z } = spot.top.clone().sub(tower.position);
    const cap = spot === lookout;
    const r = cap ? 0.182 : 0.173;
    const post = x + (cap ? 0.089 : 0.04);
    cyl(tower, sisal, post, y / 2, z, 0.054, 0.054, y - 0.052);
    cyl(tower, walnut, post, 0.077, z, 0.064, 0.064, 0.048);
    cyl(tower, wood, x, y - 0.039, z, r, r, 0.044, 48);
    cyl(tower, cap ? sand : jade, x, y - 0.009, z, r, r, 0.018, 48);
    if (cap) {
      const bolster = mesh(tower, new T.TorusGeometry(0.169, 0.023, 16, 54, PI * 0.96), sienna, x, y + 0.014, z);
      bolster.rotation.x = -PI / 2;
      bolster.scale.z = 0.82;
      line(tower, walnut, [V(x - 0.11, y - 0.06, z), V(x - 0.11, y - 0.35, z)], 0.003);
      oval(tower, sienna, x - 0.11, y - 0.37, z, 0.044, 0.044, 0.044);
    }
  }
}
buildTower();

const wallShelves = group(room, -3.3, 0, 0);
const wallSteps = steps([
  V(-3.11, 0.45, 0.36),
  V(-3.12, 0.9, -0.07),
  V(-3.11, 1.36, -0.53),
  V(-3.105, 1.51, -1.0),
], () => -1.98);
function buildShelves() {
  const iron = mat(0x574439, { metalness: 0.35, roughness: 0.53 });
  for (const spot of wallSteps) {
    const cap = spot === wallSteps.at(-1);
    const { x, y, z } = spot.top.clone().sub(wallShelves.position);
    const width = cap ? 0.365 : 0.34;
    const pad = cap ? 0.029 : 0.012;
    const board = group(wallShelves, x, y - pad, z);
    box(board, wood, 0, -0.019, 0, 2 * x, 0.038, width, 0.009);
    box(board, cap ? sand : jade, 0, pad / 2, 0, 2 * x - 0.025, pad, width - 0.02, pad / 2);
    for (const side of [-1, 1]) {
      const bracket = group(board, -x, -0.038, side * width * 0.32);
      box(bracket, iron, 0.013, -0.095, 0, 0.026, 0.19, 0.032, 0.004);
      box(bracket, iron, x * 0.71, -0.011, 0, x * 1.42, 0.022, 0.032);
      line(bracket, iron, [V(0.012, -0.155, 0), V(x * 0.78, -0.012, 0)], 0.012);
    }
    if (cap) box(board, sienna, -x + 0.026, 0.051, 0, 0.05, 0.078, width - 0.02, 0.022);
  }
}
buildShelves();

function napHeading(route) {
  // Keep the tucked forepaws near the approach, without turning the
  // whole sleeper around when another cat appears.
  return yaw(route.at(-1).top, route.at(-2).top) - (route === wallSteps ? 0.42 : 1.7);
}
function highNap(c) {
  c.heading = c.dir;
  act(c, 'highNap', c.habit.linger ? rn(72, 145) : rn(32, 67));
}
function visitSteps(c, route, user = false) {
  // Only one visitor can approach a sleeping cat from below.
  for (const o of cats) {
    if (o.reserved?.route === route) return false;
    if (o.place?.route !== route) continue;
    if (o.mode !== 'highNap' || o.id >= residents()) return false;
    if (!user && (t - o.since < 12 || t < o.quietUntil)) return false;
  }
  return jumpUp(c, route[0]);
}
// Choose once for the whole trip. A visitor coming up from below
// needs the same narrow pads, so take the open side in that case.
function leaveSteps(c, bySteps = false) {
  const { route, level } = c.place;
  if (!level || !route.slice(0, level).every(available) || (!bySteps && rand() >= c.habit.steps))
    return drop(c);
  act(c, 'descendStep', rn(0.28, 0.5));
}
function stepsTick(c, age) {
  if (c.mode === 'highNap') {
    if (!c.partner && age >= c.timer) leaveSteps(c);
    return;
  }
  if (c.mode === 'offBalance') {
    if (age >= c.timer) slipOff(c);
    return;
  }
  if (c.mode === 'reachBed') {
    if (age >= c.timer) endVisit(c);
    return;
  }
  const { route, level } = c.place;
  if (c.mode === 'descendStep') {
    const lower = route[level - 1];
    c.heading = yaw(c.p, lower ? lower.top : c.place.base);
    // When recalled during an ascent, turn toward the room, clear of the wall.
    if (route === wallSteps && cos(c.dir) < 0) c.heading = PI / 2;
    if (age < c.timer || c.curl > 0.08 || abs(ang(c.heading - c.dir)) > 0.1) return;
    if (!lower || !available(lower)) return drop(c);
    c.reserved = lower;
    return launch(c, lower.top, 'stepDown');
  }
  const nextStep = route[level + 1];
  c.heading = nextStep ? yaw(c.p, nextStep.top) : napHeading(route);
  // Turn through the open side of the pad so the nose clears the wall.
  if (!nextStep && route === wallSteps && cos(c.dir) < 0) c.heading = PI / 2;
  if (age < c.timer || abs(ang(c.heading - c.dir)) > 0.1) return;
  if (!nextStep) return highNap(c);

  const owner = cats.find((o) => o.place === nextStep);
  if (!owner) {
    c.reserved = nextStep;
    launch(c, nextStep.top, 'up');
  } else if (owner.mode === 'highNap' && owner.id < residents()) {
    // A look from below doesn't interrupt the nap or even pair the cats.
    if (c.mode !== 'peek') return act(c, 'peek', rn(0.8, 1.75));
    if (rand() < (c.habit === lively ? 0.15 : 0.38)) return leaveSteps(c);
    c.partner = owner;
    owner.partner = c;
    c.sparPaw = choosePaw(c, 0);
    c.persistent = rand() < (c.habit === lively ? 0.72 : 0.39);
    act(c, 'reachBed', c.persistent ? 2.42 : 1.32);
  }
}

function endVisit(c) {
  const owner = c.partner;
  c.partner = owner.partner = null;
  owner.quietUntil = t + rn(12, 24);
  // Usually the visitor backs off. Only a second push can dislodge
  // the sleeper. Keep its original nap clock and pose if it stays.
  const outcome = rand();
  if (c.persistent && outcome < (owner.habit.linger ? 0.24 : 0.43)) {
    if (outcome < 0.1) act(c, 'offBalance', 0.54);
    else act(c, 'climbStep', 0.78);
    if (outcome < 0.18) act(owner, 'offBalance', 0.54);
    else drop(owner);
  } else if (outcome > (c.persistent ? 0.67 : 0.92)) slipOff(c);
  else leaveSteps(c);
}

// The cat below leads each exchange. The paw crosses the lip at 0.4 s.
// Only then does the sleeper lift its chin and sweep one foreleg down.
function reachAge(c) {
  const age = t - c.since;
  return c.persistent && age >= 1.1 ? age - 1.1 : age;
}
function ledgeAction(c) {
  const a = reachAge(c);
  const lift = restPulse(a, 0.08, 0.29, 0.71, 0.96);
  const reach = restPulse(a, 0.25, 0.46, 0.63, 0.83);
  return {
    paw: c.sparPaw, kind: 'edge', lift, reach, curl: lift - reach,
    pitch: -0.14, gaze: 0, flinch: restPulse(a, 0.73, 0.87, 0.9, 1.1),
  };
}
function defendBed(c) {
  const visitor = c.partner;
  const a = reachAge(visitor);
  return {
    turn: ang(yaw(c.p, visitor.p) - c.dir),
    wake: restPulse(t - visitor.since, 0.4, 0.64, visitor.timer - 0.39, visitor.timer),
    swat: restPulse(a, 0.56, 0.75, 0.8, 1.04),
    lift: restPulse(a, 0.54, 0.66, 0.69, 0.84),
  };
}
function bedPaw(c, guard, mid, ankle, toe, pawQ) {
  const { turn, lift, swat } = guard;
  const d = cl((range(c.p, c.partner.p) - 0.244 * c.partner.size) / c.size, 0.19, 0.254);
  const height = cl((c.partner.p.y - c.p.y + 0.30 * c.partner.size) / c.size, 0.06, 0.15);
  const p = V(sin(turn) * d, height, cos(turn) * d);
  mid.lerp(V(p.x * 0.47, 0.091, 0.086 + p.z * 0.35), swat);
  ankle.lerp(V(p.x * 0.81, p.y + 0.034, p.z * 0.85), swat);
  toe.lerp(p, swat);
  ankle.y += 0.052 * lift;
  toe.y += 0.069 * lift;
  pawQ.slerp(rot(0.47 - 0.54 * lift, turn, 0), swat);
}

function slipOff(c) {
  const { base } = c.place;
  // Opposite sides of the landing area, even if both lose their footing.
  const target = base.clone();
  target.z += c.place === c.place.route.at(-1) ? -0.29 : 0.29;
  for (let i = 0; i < 4 && !clear(target, 0.39, c); i++)
    target.x -= Math.sign(base.x) * 0.16;
  launch(c, target, 'slip');
}
