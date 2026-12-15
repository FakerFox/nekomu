// A little weighted, spring-mounted visitor. A paw impulse tilts the
// stalk. The next paw aims at the current position of the moving ball.
const visitor = group(),
  stalk = group(visitor, 0, 0.019, 0),
  teal = mat(0x267877),
  mustard = mat(0xfab038),
  pearl = mat(0xfff3ce);
ao(visitor, 0, 0, 0.21, 0.21, 0.73);
oval(visitor, teal, 0, 0.014, 0, 0.061, 0.016, 0.061);
cyl(visitor, mustard, 0, 0.023, 0, 0.041, 0.046, 0.009);
let wire = [];
for (let i = 0; i < 105; i++) wire.push(V(0.009 * cos(i * 0.47), 0.001 + i * 0.00095, 0.009 * sin(i * 0.47)));
line(stalk, teal, wire, 0.0029, 116);
oval(stalk, teal, 0, 0.126, 0, 0.051, 0.046, 0.047);
oval(stalk, mustard, 0, 0.098, 0, 0.05, 0.013, 0.049);
for (let s of [-1, 1]) {
  let a = group(stalk, s * 0.024, 0.154, 0);
  a.rotation.z = -s * 0.5;
  cyl(a, teal, 0, 0.015, 0, 0.002, 0.003, 0.036, 10);
  oval(a, rose, 0, 0.034, 0, 0.011, 0.011, 0.011);
  oval(stalk, pearl, s * 0.019, 0.132, -0.04, 0.014, 0.016, 0.009);
  oval(stalk, 0x273431, s * 0.017, 0.134, -0.048, 0.006, 0.008, 0.004);
}
visitor.visible = false;
let curious = null,
  tipX = 0,
  tipZ = 0,
  spinX = 0,
  spinZ = 0;
const taps = [1.12, 2.39, 2.68, 2.99, 3.38, 4.41, 4.68, 4.94, 5.21, 5.57];
function investigate(c) {
  if (curious && curious !== c) act(curious, 'wait', 0.75);
  curious = c;
  let aim = choose(c, 0.345 * c.size, overview ? c.dir : camAngle + 1.22, 0.31);
  c.heading = yaw(c.p, aim);
  c.speed = 0;
  c.hitIndex = 0;
  c.backstep = 0;
  c.backoff = valid(ahead(c.p, c.heading, -0.054 * c.size)) ? 0.05 : 0;
  c.punchFrom = c.p.clone();
  visitor.position.copy(ahead(c.p, c.heading, 0.344 * c.size));
  visitor.position.y = 0;
  visitor.scale.setScalar(c.size);
  visitor.rotation.y = c.heading;
  visitor.visible = true;
  tipX = tipZ = spinX = spinZ = 0;
  act(c, 'inspect');
}
function toyStep(dt) {
  if (!visitor.visible) return;
  let c = curious;
  if (c && c.mode === 'punch' && t - c.since >= taps[c.hitIndex]) {
    let s = c.hitIndex++ % 2 ? 1 : -1;
    spinX += c.hitIndex === 1 ? 7 : 13;
    spinZ += s * (c.hitIndex === 1 ? 2.8 : 7);
    for (let b of cats)
      if (b !== c && range(b.p, visitor.position) < 1.62 && !b.flight && !b.partner && !b.den) {
        b.alertUntil = t + 0.73;
        b.alertPoint = visitor.position.clone();
      }
  }
  spinX -= dt * (232 * tipX + 6.2 * spinX);
  spinZ -= dt * (232 * tipZ + 6.2 * spinZ);
  tipX = cl(tipX + spinX * dt, -0.75, 0.99);
  tipZ = cl(tipZ + spinZ * dt, -0.8, 0.8);
  stalk.rotation.set(tipX, 0.48 + tipZ * 0.65, tipZ, 'ZXY');
}
function interaction(c, age) {
  let toy = c.mode === 'punch',
    fight = c.mode === 'spar';
  if (!toy && !fight) return null;
  let hits = toy ? taps : c.lead ? [1.24, 2.25, 2.57, 3.59] : [1.79, 3.02, 3.31];
  let answer = c.lead ? [1.79, 3.02, 3.31] : [1.24, 2.25, 2.57, 3.59];
  let reach = 0,
    lift = 0,
    paw = -1,
    curl = 0,
    flinch = 0;
  for (let i = 0; i < hits.length; i++) {
    let a = age - hits[i],
      slow = toy && i === 0;
    if (a < -(slow ? 0.71 : 0.157) || a > 0.206) continue;
    let l = sm(slow ? -0.71 : -0.157, slow ? -0.19 : -0.055, a) * sm(0.206, 0.044, a);
    if (l <= lift) continue;
    lift = l;
    paw = (i + (fight && !c.lead ? 1 : 0)) % 2 ? 1 : -1;
    reach = sm(slow ? -0.32 : -0.102, 0, a) * sm(slow ? 0.177 : 0.135, 0.014, a);
    curl = l * (1 - reach);
  }
  if (fight)
    for (let q of answer) flinch = max(flinch, sm(q - 0.007, q + 0.109, age) * sm(q + 0.35, q + 0.115, age));
  if (toy) flinch = sm(1.12, 1.29, age) * sm(2.15, 1.46, age);
  let tilt = toy ? sm(0, 0.32, age) * sm(1.04, 0.53, age) - 0.78 * sm(3.48, 3.75, age) * sm(4.4, 4, age) : 0;
  let warn = fight ? sm(0.04, 0.55, age) * sm(4.23, 3.66, age) : sm(1.14, 1.36, age) * sm(2.34, 1.65, age);
  return { toy, paw, lift, reach, curl, flinch, tilt, warn };
}

// The carton has a low entry lip. Each foot makes a separate contact
// on or beyond the rim before the hindquarters follow.
const board = mat(0xc9945c),
  inside = mat(0xe7b779),
  edge = mat(0xf4d294),
  stamp = mat(0x945537);
function carton(x, z, a, fabric) {
  let g = group(room, x, 0, z);
  g.rotation.y = a;
  g.userData.skip = true;
  ao(g, 0, 0, 0.81, 0.89, 0.72);
  box(g, board, 0, 0.006, 0, 0.443, 0.012, 0.475);
  box(g, cloth(fabric), 0, 0.018, 0, 0.423, 0.021, 0.455, 0.01);
  for (let s of [-1, 1]) {
    box(g, board, s * 0.216, 0.084, 0, 0.011, 0.168, 0.475, 0.0015);
    box(g, edge, s * 0.216, 0.168, 0, 0.011, 0.002, 0.475);
    let flap = box(g, inside, s * 0.259, 0.156, 0, 0.085, 0.005, 0.458, 0.001);
    flap.rotation.z = -s * 0.277;
    let y = s < 0 ? 0.093 : 0.172;
    box(g, inside, 0, y * 0.5, s * 0.232, 0.424, y, 0.011, 0.0015);
    box(g, edge, 0, y, s * 0.232, 0.424, 0.002, 0.011);
    box(g, stamp, 0, y * 0.53, s * 0.238, 0.087, 0.015, 0.002, 0.001);
    for (let x of [-0.146, 0.146]) {
      oval(g, stamp, x, 0.039, s * 0.238, 0.018, 0.014, 0.001, false);
      for (let i = -1; i <= 1; i++)
        oval(g, stamp, x + i * 0.015, 0.061 - i * i * 0.005, s * 0.238, 0.0055, 0.007, 0.001, false);
    }
  }
  let center = g.position.clone();
  return { g, center, base: ahead(center, a, -0.54), dir: a, owner: null };
}
const dens = [
  carton(-0.38, -2.35, PI, 0x91ae9a),
  carton(2.68, -0.79, PI / 2, 0x69848c),
  carton(1.84, 2.27, 0, 0xd48365),
];
function tucked(c) {
  return c.mode === 'boxin' || c.mode === 'boxsleep' || c.mode === 'boxout';
}
function unbox(c) {
  if (c.den) c.den.owner = null;
  c.den = null;
  c.afterDen = null;
  c.insideStep = null;
}
function seekBox(c, specific) {
  let options = dens
    .filter((d) => !d.owner && (!specific || d === specific))
    .sort((a, b) => range(c.p, a.base) - range(c.p, b.base));
  if (!options.length) return false;
  let d = (c.den = options[0]);
  d.owner = c;
  go(c, d.base, 'boxwalk');
  return true;
}
function exitDen(c, then) {
  c.afterDen = then || null;
  if (c.mode === 'boxsleep') {
    act(c, 'boxout', 2.28);
    c.dir = c.den.dir;
    c.ground = null;
  } else if (c.mode === 'boxin') c.leaveEarly = true;
}
function denTick(c) {
  let d = c.den,
    age = t - c.since;
  if (c.mode === 'boxsleep') {
    if (age >= c.timer) exitDen(c);
    return;
  }
  let out = c.mode === 'boxout',
    v = cl((age - (out ? 0.62 : 0)) / (out ? 1.66 : 2.13));
  if (out) {
    c.dir = d.dir + PI * sm(0, 0.64, age);
    c.heading = c.dir;
    c.root.rotation.y = c.dir;
  }
  let delta = out ? 0.54 : c.denStart;
  let f = sm(0.042, 0.96, v),
    offset = delta * f;
  let p = ahead(d.center, d.dir, out ? -offset : offset - delta);
  p.y = 0.028 * (out ? 1 - sm(0.28, 0.83, v) : sm(0.28, 0.83, v));
  c.p.copy(p);
  c.insideStep = { out, v, offset, delta };
  if (age < c.timer) return;
  c.insideStep = null;
  if (out) {
    let fn = c.afterDen;
    unbox(c);
    c.ground = null;
    c.p.copy(d.base);
    act(c, 'stretch', 3.44);
    if (fn) fn();
  } else {
    act(c, 'boxsleep', rn(8, 16));
    c.ground = null;
    if (c.leaveEarly) {
      c.leaveEarly = false;
      exitDen(c, c.afterDen);
    }
  }
}
function denLeg(c, l) {
  let { out, v, offset, delta } = c.insideStep,
    S = c.size,
    front = l < 2,
    s = l % 2 ? 1 : -1;
  let lip = out ? 0.232 : delta - 0.232,
    start = out ? 0.028 : 0,
    end = 0.028 - start,
    peak = 0.093;
  let u = v - (s > 0 ? 0.071 : 0),
    z = (front ? 0.13 : -0.121) * S,
    y = start,
    roll = 0;
  function step(a, b, target, h, high) {
    let f = cl((u - a) / (b - a));
    z = mix(z, target, sm(0, 1, f));
    y = mix(y, h, sm(0, 1, f)) + high * hump(f);
    if (f > 0 && f < 1) roll = 0.79 * hump(f) * cos(PI * f * 0.68);
  }
  if (front) {
    step(0.024, 0.182, lip, peak, 0.052);
    step(0.224, 0.443, lip + 0.159, end, 0.084);
    step(0.526, 0.767, delta + 0.13 * S, end, 0.046);
  } else {
    step(0.169, 0.394, lip - 0.212, start, 0.046);
    step(0.415, 0.683, lip + 0.04, end, 0.134);
    step(0.707, 0.902, delta - 0.121 * S, end, 0.051);
  }
  return { p: V(s * (front ? 0.04 : 0.045), (y - c.p.y) / S, (z - offset) / S), roll };
}
