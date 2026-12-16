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
      line(bracket, iron, [V(0.012, -0.155, 0), V(x * 1.17, -0.012, 0)], 0.012);
    }
    if (cap) box(board, sienna, -x + 0.026, 0.051, 0, 0.05, 0.078, width - 0.02, 0.022);
  }
}
buildShelves();

function highNap(c) {
  act(c, 'highNap', c.habit.linger ? rn(72, 145) : rn(32, 67));
}
function visitSteps(c, route, user = false) {
  // Only one visitor can approach a sleeping cat from below.
  for (const o of cats) {
    if (o.reserved?.route === route) return false;
    if (o.place?.route !== route) continue;
    if (o.mode !== 'highNap' || o.id >= residents()) return false;
    if (!user && t - o.since < 12) return false;
  }
  return jumpUp(c, route[0]);
}
function stepsTick(c, age) {
  if (c.mode === 'highNap') {
    if (age >= c.timer) drop(c);
    return;
  }
  if (c.mode === 'climbStep') {
    if (age < c.timer) return;
    const { route, level } = c.place;
    if (level === route.length - 1) {
      // Turn in place before tucking the head toward the open edge.
      c.heading = route === wallSteps ? 0.1 : 3.27;
      if (abs(ang(c.heading - c.dir)) < 0.09) highNap(c);
      return;
    }
    const skip = route === wallSteps && level < 2 && available(route[level + 2]) &&
      rand() < (c.habit === lively ? 0.72 : 0.25);
    const nextStep = route[level + (skip ? 2 : 1)];
    const owner = cats.find((o) => o.place === nextStep);
    if (!owner) {
      c.reserved = nextStep;
      launch(c, nextStep.top, 'up');
    } else if (owner.mode === 'highNap' && owner.id < residents()) {
      c.partner = owner;
      owner.partner = c;
      for (const cat of [c, owner]) {
        cat.heading = yaw(cat.p, cat.partner.p);
        cat.lead = cat === c;
        cat.sparPaw = choosePaw(cat, 0);
        act(cat, 'faceOff', 0.8);
      }
    }
    return;
  }
  const other = c.partner;
  if (c.mode === 'faceOff') {
    if (age > c.timer && [c, other].every((cat) => abs(ang(cat.dir - cat.heading)) < 0.13)) {
      for (const cat of [c, other]) act(cat, 'spar', 1.92);
    }
    return;
  }
  if (age < c.timer || !c.lead) return;
  c.partner = other.partner = null;
  // A determined napper is more likely to keep the bed or win it back.
  const wins = rand() < 0.44 + 0.21 * (!!c.habit.linger - !!other.habit.linger);
  const outcome = rand();
  if (outcome < 0.16) {
    slipOff(c);
    slipOff(other);
    return;
  }
  const loser = wins ? other : c;
  if (outcome < 0.55) slipOff(loser);
  else drop(loser);
  if (wins) act(c, 'climbStep', 0.7);
  else act(other, 'climbStep', 0.15);
}

function slipOff(c) {
  const { base } = c.place;
  // Opposite sides of the landing area, even if both lose their footing.
  const target = base.clone();
  target.z += c.lead ? 0.29 : -0.29;
  for (let i = 0; i < 4 && !clear(target, 0.39, c); i++)
    target.x -= Math.sign(base.x) * 0.16;
  launch(c, target, 'slip');
}
