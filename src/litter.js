// R13 (scent spot exploration -> flehmen response) and R14 (stoic litter box).
// Loaded after objects.js in the shared simulation bundle.

const LITTER_TOTAL = 11.2;
const LITTER_SAND_Y = 0.032;

function buildLitterBox() {
  // Use a local deterministic PRNG for the granular sand texture so module
  // initialization never perturbs the shared simulation PRNG seed.
  let s = 13379;
  const lrand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const sandTex = texture(256, (ctx, n) => {
    ctx.fillStyle = '#ddd3c0';
    ctx.fillRect(0, 0, n, n);
    const palette = ['#cfc2ac', '#e8e0d0', '#bfb29c', '#d5c9b4', '#b4a690'];
    for (let i = 0; i < 4200; i++) {
      ctx.fillStyle = palette[Math.floor(lrand() * palette.length)];
      const x = lrand() * n;
      const y = lrand() * n;
      const r = 0.8 + lrand() * 2.1;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
    }
  });
  sandTex.repeat.set(2, 2);

  // Place along the south wall between the bed (x <= -1.84) and the bookcase
  // (x >= -0.545). The passage behind the bed ends just before the tray.
  const g = group(room, -1.18, 0, 2.42);
  g.userData.skip = true;
  ao(g, 0, 0, 0.86, 0.78, 0.62);

  const shell = mat(0xe9e1d4, { roughness: 0.48 });
  const rim = mat(0x7c988e, { roughness: 0.52 });
  const sandMat = mat(0xe6dcc9, { map: sandTex, bumpMap: sandTex, bumpScale: 0.004, roughness: 0.96 });
  const matCloth = cloth(0x889e95);

  // Base tray and thin mineral sand bed (no waste rendered).
  box(g, shell, 0, 0.008, 0, 0.48, 0.016, 0.42, 0.006);
  box(g, sandMat, 0, 0.023, 0, 0.448, 0.016, 0.388, 0.004);

  // Side and rear walls, plus a lower front entry lip facing into the room (-z).
  for (const side of [-1, 1]) {
    box(g, shell, side * 0.232, 0.068, 0, 0.016, 0.132, 0.42, 0.004);
    box(g, rim, side * 0.232, 0.136, 0, 0.022, 0.012, 0.426, 0.005);
  }
  box(g, shell, 0, 0.074, 0.202, 0.48, 0.144, 0.016, 0.004);
  box(g, rim, 0, 0.148, 0.202, 0.486, 0.012, 0.022, 0.005);
  box(g, shell, 0, 0.036, -0.202, 0.46, 0.072, 0.016, 0.004);
  box(g, rim, 0, 0.074, -0.202, 0.466, 0.01, 0.02, 0.004);

  // Small litter-catching mat just outside the entry lip.
  box(g, matCloth, 0, 0.003, -0.288, 0.42, 0.006, 0.14, 0.003, false);

  const center = g.position.clone();
  return {
    g,
    center,
    base: V(-1.18, 0, 1.82),
    dir: 0,
    faceDir: PI,
    owner: null,
  };
}

const litterBox = buildLitterBox();

function litterAvailable() {
  return !litterBox.owner;
}

function resetLitter(c) {
  if (litterBox.owner === c) litterBox.owner = null;
  c.litter = null;
  c.litterCooldown = 0;
  c.scentTarget = null;
  c.scentSniff = false;
}

function releaseLitter(c) {
  if (litterBox.owner === c) litterBox.owner = null;
  const wasInside = c.mode === 'litter' || (c.litter && c.p.z > 1.92);
  c.litter = null;
  if (wasInside) {
    c.p.copy(litterBox.base);
    c.p.y = 0;
    c.ground = null;
  }
}

function clearScent(c) {
  c.scentTarget = null;
  c.scentSniff = false;
}

function seekLitter(c) {
  if (!litterAvailable() || t < (c.litterCooldown || 0)) return false;
  if (!clear(litterBox.base, 0.36, c)) return false;
  litterBox.owner = c;
  c.litter = litterBox;
  go(c, litterBox.base, 'litterwalk');
  return true;
}

function arriveLitter(c) {
  c.heading = litterBox.dir;
  if (abs(ang(c.dir - litterBox.dir)) < 0.08 && c.speed < 0.08) {
    c.ground = null;
    c.dir = litterBox.dir;
    c.heading = litterBox.dir;
    c.speed = c.actual = 0;
    c.litterStart = c.p.clone();
    act(c, 'litter', LITTER_TOTAL);
  }
}

// 4-stage litter sequence:
// 1) 0.0..1.7s  step in and turn to face the room
// 2) 1.7..3.4s  dig / scratch sand with front paws
// 3) 3.4..7.4s  stoic "kiritto" freeze (slight squat, straight back, perked ears, unblinking stare)
// 4) 7.4..11.2s cover sand with front paws, then step back out
function litterTick(c, dt) {
  const age = t - c.since;
  const start = c.litterStart || litterBox.base;
  if (age < 1.7) {
    const moveU = sm(0.05, 1.1, age);
    c.p.lerpVectors(start, litterBox.center, moveU);
    c.p.y = LITTER_SAND_Y * sm(0.32, 0.85, moveU);
    const turnU = sm(1.05, 1.68, age);
    c.dir = litterBox.dir + PI * turnU;
    c.heading = c.dir;
  } else if (age < 9.3) {
    c.p.copy(litterBox.center);
    c.p.y = LITTER_SAND_Y;
    const coverYaw = 0.22 * sm(7.45, 7.85, age) * sm(9.25, 8.85, age);
    c.dir = litterBox.faceDir + coverYaw;
    c.heading = c.dir;
  } else {
    const exitU = sm(9.3, LITTER_TOTAL, age);
    c.p.lerpVectors(litterBox.center, litterBox.base, exitU);
    c.p.y = LITTER_SAND_Y * (1 - sm(0.25, 0.78, exitU));
    c.dir = litterBox.faceDir;
    c.heading = c.dir;
  }
  c.root.rotation.y = c.dir;
  c.speed = c.actual = 0;

  if (age >= c.timer) {
    if (litterBox.owner === c) litterBox.owner = null;
    c.litter = null;
    c.litterStart = null;
    c.litterCooldown = t + rn(45, 80);
    c.p.copy(litterBox.base);
    c.p.y = 0;
    c.ground = null;
    act(c, 'wait', rn(0.8, 1.5));
  }
}

function litterFrame(c, age, dt) {
  if (c.mode !== 'litter') return null;
  const enterStep = age < 1.15 ? sm(0.05, 0.25, age) * sm(1.15, 0.9, age) : 0;
  const exitStep = age > 9.3 ? sm(9.3, 9.5, age) * sm(LITTER_TOTAL, LITTER_TOTAL - 0.2, age) : 0;
  const walkU = enterStep > 0 ? cl((age - 0.05) / 1.05) : exitStep > 0 ? cl((age - 9.3) / 1.9) : 0;
  const dig = sm(1.72, 1.95, age) * sm(3.38, 3.12, age);
  const freeze = sm(3.42, 3.78, age) * sm(7.38, 7.05, age);
  const cover = sm(7.45, 7.7, age) * sm(9.25, 9.0, age);
  const scratchAmt = max(dig, cover);
  const scratchPhase = (age - (cover > dig ? 7.45 : 1.72)) * 13.5;
  const activePaw = Math.floor(scratchPhase / (PI * 2)) % 2 === 0 ? 1 : -1;
  const rake = scratchAmt * (0.5 + 0.5 * sin(scratchPhase));
  const lift = scratchAmt * max(0, cos(scratchPhase));

  return {
    enterStep,
    exitStep,
    walkU,
    dig,
    freeze,
    cover,
    scratchAmt,
    activePaw,
    rake,
    lift,
    // Drop hindquarters slightly while straightening chest & spine during the stoic freeze.
    rearY: -0.058 * freeze - 0.012 * scratchAmt,
    rearZ: -0.016 * freeze,
    chestY: 0.016 * freeze - 0.022 * scratchAmt,
    chestZ: -0.012 * freeze + 0.008 * scratchAmt,
    waistY: 0.006 * freeze + 0.008 * scratchAmt,
    headPitch: -0.045 * freeze + 0.46 * scratchAmt,
    headWeight: cl(freeze + scratchAmt),
    earX: 0.26 * freeze + 0.06 * scratchAmt,
    earZ: -0.1 * freeze,
    earQuiet: cl(freeze + 0.6 * scratchAmt),
    blinkScale: 1 - 0.95 * freeze,
  };
}

function litterLeg(c, l, lt, foot) {
  const front = l < 2;
  const s = l % 2 ? 1 : -1;
  const stepping = max(lt.enterStep, lt.exitStep);
  if (stepping > 0.01) {
    const legPhase = lt.walkU * PI * 2 + (front ? 0 : PI) + (s > 0 ? 0.6 : 0);
    const swing = max(0, sin(legPhase));
    foot.y += 0.062 * swing * stepping;
    foot.z += 0.036 * cos(legPhase) * stepping;
    return;
  }
  if (lt.freeze > 0.01) {
    if (!front) {
      foot.z += 0.044 * lt.freeze;
      foot.x += s * 0.014 * lt.freeze;
    } else {
      foot.z -= 0.01 * lt.freeze;
    }
  }
  if (front && lt.scratchAmt > 0.01 && s === lt.activePaw) {
    foot.z += (0.045 - 0.085 * lt.rake) * lt.scratchAmt;
    foot.y += (0.016 + 0.038 * lt.lift) * lt.scratchAmt;
    foot.x -= s * 0.014 * lt.rake * lt.scratchAmt;
  }
}

function litterTail(lt, angle, yaw, f) {
  // Hold the tail neatly curved and completely still during the stoic freeze.
  const freezeAngle = 0.28 + 0.55 * sin(2.2 * f);
  const freezeYaw = 0.14 * f;
  return {
    angle: mix(angle, freezeAngle, lt.freeze),
    yaw: mix(yaw, freezeYaw, lt.freeze),
  };
}

// R13: Scent spots around the room (door mat edge, carton corners, outside the
// litter box, feeding/rug area, and recent spots where other cats rested).
const staticScentSpots = [
  { id: 'doormat', stand: V(-2.22, 0, 0.92), target: V(-2.85, 0, 1.22) },
  { id: 'box0', stand: V(-0.72, 0, -1.86), target: V(-0.38, 0, -2.35) },
  { id: 'box1', stand: V(2.1, 0, -0.42), target: V(2.68, 0, -0.79) },
  { id: 'box2', stand: V(1.48, 0, 1.78), target: V(1.84, 0, 2.27) },
  { id: 'litterEdge', stand: V(-0.84, 0, 1.78), target: V(-1.18, 0, 2.3) },
  { id: 'rugEdge', stand: V(-0.22, 0, -0.15), target: V(-0.55, 0, -0.55) },
];

const catTrails = [];
let nextTrailSample = 0;

function litterStep(dt) {
  if (t < nextTrailSample) return;
  nextTrailSample = t + 2.5;
  for (const c of cats) {
    if (!c.root.visible || c.place || c.flight || c.p.y > 0.05) continue;
    if (!['nap', 'roll', 'loaf', 'sideSit', 'sit', 'groom', 'groomed', 'sniff'].includes(c.mode)) continue;
    if (!valid(c.p)) continue;
    const existing = catTrails.find((tr) => tr.catId === c.id);
    if (existing) {
      existing.pos.copy(c.p);
      existing.time = t;
    } else {
      catTrails.push({ catId: c.id, pos: c.p.clone(), time: t });
      if (catTrails.length > 4) catTrails.shift();
    }
  }
}

function collectScentSpots(c) {
  const list = staticScentSpots.slice();
  if (food.visible) {
    const dir = yaw(food.position, c.p);
    const stand = within(ahead(food.position, dir, 0.38));
    stand.y = 0;
    list.push({ id: 'food', stand, target: food.position.clone() });
  }
  for (const tr of catTrails) {
    if (tr.catId === c.id || t - tr.time > 90) continue;
    const dir = yaw(tr.pos, c.p);
    const stand = within(ahead(tr.pos, dir, 0.28));
    stand.y = 0;
    list.push({ id: 'trail:' + tr.catId, stand, target: tr.pos.clone() });
  }
  return list.filter((s) => valid(s.stand) && range(c.p, s.stand) > 0.45 && clear(s.stand, 0.48, c));
}

function seekScent(c) {
  const options = collectScentSpots(c);
  if (!options.length) return false;
  const pick = options[Math.floor(rand() * options.length)];
  c.scentTarget = pick.target.clone();
  c.scentSniff = false;
  go(c, pick.stand, 'scentwalk');
  return true;
}

function arriveScent(c) {
  if (c.scentTarget) c.heading = yaw(c.p, c.scentTarget);
  if (!c.scentTarget || abs(ang(c.dir - c.heading)) < 0.28) {
    c.scentSniff = true;
    act(c, 'sniff', rn(1.8, 3.0));
  }
}

function scentFlehmenChance(c) {
  const chance = c.scentSniff ? 0.65 : 0.35;
  c.scentSniff = false;
  c.scentTarget = null;
  return chance;
}
