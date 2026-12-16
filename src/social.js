// Social stance switching (R06: human vs. cat attitude) and
// flocking / behavior contagion (R07: gathering around food & interesting activity).
// Loaded between needs.js and behavior.js in the shared simulation bundle.

const HUMAN_STANCE_MODES = new Set(['call', 'pet', 'greet', 'wand', 'flick']);
const CAT_STANCE_MODES = new Set(['meet', 'groom', 'groomed', 'spar', 'pursue', 'flee', 'tease', 'reachBed']);
const CONTAGION_MODES = new Set(['inspect', 'punch', 'stare', 'eat', 'highNap', 'perch']);
const FLOCK_IDLE_MODES = new Set(['wait', 'sit', 'loaf', 'sideSit', 'walk', 'sniff']);
const HUMAN_VOICE_MODES = new Set(['call', 'pet', 'greet', 'wait', 'sit', 'walk', 'loaf', 'sideSit', 'perch']);

let socialScanAt = -1;

function inReplay(c) {
  if (typeof review !== 'undefined' && review) return true;
  if (typeof actors !== 'undefined' && actors && actors.includes(c)) return true;
  return false;
}

function resetSocial(c) {
  c.stance = 'solo';
  c.stanceSince = t;
  c.stanceTarget = null;
  c.humanBlend = 0;
  c.catBlend = 0;
  c.catAlert = 0;
  c.humanHoldUntil = 0;
  c.humanRubNext = t + 5;
  c.socialCooldown = t + 3;
  c.flock = null;
  c.contagionUntil = 0;
  c.lastBroadcastKey = null;
}

function clearFlock(c) {
  if (c) c.flock = null;
}

function socialCanAct(c) {
  if (!c || c.thunder || !autonomousAllowed(c)) return false;
  if (c.exit || c === passenger || c.id >= residents()) return false;
  if (c.flight || c.place || c.reserved || c.den || c.partner || c.feather) return false;
  if (c === curious || c === ballOwner || c === foodOwner) return false;
  if (c.mode === 'wait' && c.timer > 10) return false;
  if (guardsRest(c)) return false;
  return true;
}

function nearestResidentCat(c) {
  let best = null;
  let bestDist = Infinity;
  const maxId = residents();
  for (let i = 0; i < cats.length; i++) {
    const o = cats[i];
    if (o === c || !o.root.visible || o.id >= maxId || tucked(o)) continue;
    if (abs(o.p.y - c.p.y) > 0.45) continue;
    const d = range(c.p, o.p);
    if (d < bestDist) {
      bestDist = d;
      best = o;
    }
  }
  return { cat: best, dist: bestDist };
}

function setStance(c, stance, target = null) {
  if (c.stance !== stance) {
    c.stance = stance;
    c.stanceSince = t;
  }
  c.stanceTarget = target;
}

// R06: Update each cat's social stance ('human' / 'cat' / 'solo') and stance-driven reactions.
function tickSocial(c, dt) {
  if (!c.stance) resetSocial(c);
  if (inReplay(c)) {
    c.stance = 'solo';
    c.stanceTarget = null;
    c.humanBlend = 0;
    c.catBlend = 0;
    c.catAlert = 0;
    return;
  }

  const near = nearestResidentCat(c);
  const closeCamera = c === selected && !overview && camDist < 2.35;
  const awake = !c.flight && (c.curl || 0) < 0.25 && !tucked(c);

  if (c.partner || CAT_STANCE_MODES.has(c.mode)) {
    setStance(c, 'cat', c.partner || near.cat);
  } else if (HUMAN_STANCE_MODES.has(c.mode)) {
    c.humanHoldUntil = max(c.humanHoldUntil || 0, t + 3.5);
    setStance(c, 'human', null);
  } else if (closeCamera && awake && (!near.cat || near.dist > 0.95)) {
    setStance(c, 'human', null);
  } else if (near.cat && near.dist < 1.35 && awake) {
    setStance(c, 'cat', near.cat);
  } else if (closeCamera && awake && t < (c.humanHoldUntil || 0)) {
    setStance(c, 'human', null);
  } else {
    setStance(c, 'solo', null);
  }

  const isHuman = c.stance === 'human';
  const isCat = c.stance === 'cat';
  c.humanBlend = damp(c.humanBlend || 0, isHuman ? 1 : 0, isHuman ? 6.5 : 4.5, dt);
  c.catBlend = damp(c.catBlend || 0, isCat ? 1 : 0, isCat ? 7.5 : 4.5, dt);

  let targetAlert = 0;
  if (isCat) {
    if (c.mode === 'spar' || c.mode === 'flee') {
      targetAlert = 1;
    } else if (c.mode === 'groom' || c.mode === 'groomed') {
      targetAlert = 0;
    } else if (c.partner) {
      targetAlert = c.social === 'groom' ? 0.1 : 0.6;
    } else if (near.cat && near.dist < 1.25) {
      targetAlert = max(sm(1.25, 0.45, near.dist) * 0.72, (c.warnTail || 0) * 0.85);
    }
  }
  c.catAlert = damp(c.catAlert || 0, targetAlert, targetAlert > (c.catAlert || 0) ? 9 : 4.5, dt);

  if (isHuman) {
    tickHumanStance(c, dt, closeCamera);
  } else if (isCat) {
    tickCatStance(c, dt, near);
  }
  tickFlockMember(c);
}

function tickFlockMember(c) {
  const f = c.flock;
  if (!f) return;
  if (f.kind === 'food') {
    if (
      !food.visible ||
      t > f.until ||
      c === foodOwner ||
      c.partner ||
      c.flight ||
      c.place ||
      c.den ||
      c.exit ||
      c === passenger ||
      !autonomousAllowed(c)
    ) {
      c.flock = null;
      return;
    }
    if (c.mode === 'walk') {
      if (range(c.p, c.goal) < 0.14) {
        f.arrived = true;
        c.heading = yaw(c.p, food.position);
        act(c, rand() < 0.65 ? 'sniff' : 'greet', rn(1.5, 2.5));
        hear(c, food.position, 1.8);
        if (t >= (c.voiceUntil || 0) && rand() < 0.45) {
          speak(c, rand() < 0.6 ? 'meow' : 'trill');
        }
      }
    } else if (f.arrived) {
      c.heading = yaw(c.p, food.position);
      if ((c.mode === 'wait' || c.mode === 'sit') && t - c.since > 1.2) {
        const nextMode = rand() < 0.55 ? 'sniff' : rand() < 0.75 ? 'greet' : 'sit';
        act(c, nextMode, rn(1.4, 2.4));
        hear(c, food.position, 1.4);
      }
    }
    return;
  }

  if (t > f.until || !socialCanAct(c)) {
    c.flock = null;
    return;
  }
  if (c.mode === 'walk' && range(c.p, c.goal) < 0.14) {
    c.heading = yaw(c.p, f.target);
    hear(c, f.target, 2.0);
    if (f.kind === 'watch') {
      act(c, rand() < 0.55 ? 'sit' : 'sniff', rn(2.0, 3.6));
    } else {
      const restMode = rand() < 0.45 ? 'loaf' : rand() < 0.5 ? 'sideSit' : 'sit';
      act(c, restMode, rn(4.5, 9.0));
    }
    c.flock = null;
  }
}

function tickHumanStance(c, dt, closeCamera) {
  // Cats in human stance vocalize more readily with affectionate meow / trill.
  if (
    c.id < residents() &&
    c !== passenger &&
    !c.flight &&
    (c.curl || 0) < 0.05 &&
    (c.stretch || 0) < 0.05 &&
    (c.wash || 0) < 0.02 &&
    (c.groom || 0) < 0.02 &&
    HUMAN_VOICE_MODES.has(c.mode) &&
    t >= (c.voiceUntil || 0) &&
    t >= (c.voiceNext || 0)
  ) {
    const rate = c.mode === 'greet' || c.mode === 'call' || c.mode === 'pet' ? 0.34 : closeCamera ? 0.19 : 0.12;
    if (rand() < dt * rate) {
      speak(c, rand() < 0.56 ? 'meow' : 'trill');
      c.voiceNext = t + rn(6.5, 14.5);
    }
  }

  // When selected with a close follow camera and idle, turn and nuzzle toward the camera.
  if (closeCamera && socialCanAct(c) && !c.flock) {
    if (c.mode === 'wait' || c.mode === 'greet') {
      c.heading = camAngle;
    }
    if (t >= (c.humanRubNext || 0) && (c.mode === 'wait' || c.mode === 'sit')) {
      const wantAffection = 0.14 + 0.28 * (c.needs?.affection || 0.3);
      if (rand() < dt * wantAffection) {
        const q = choose(c, rn(0.42, 0.82), camAngle, 0.36);
        if (range(c.p, q) > 0.24) {
          go(c, q, 'call');
          if (t >= (c.voiceUntil || 0) && rand() < 0.55) speak(c, 'trill');
        } else {
          c.heading = camAngle;
          act(c, 'greet', rn(2.2, 3.4));
        }
        c.humanRubNext = t + rn(8, 16);
      }
    }
  }
}

function tickCatStance(c, dt, near) {
  const o = near.cat;
  if (!o || c.partner || !socialCanAct(c) || c.flock) return;
  if (near.dist > 1.15 || t < (c.socialCooldown || 0)) return;

  // Keep ears/gaze aware of the nearby cat.
  if (near.dist < 0.95 && t >= (c.alertUntil || 0)) {
    hear(c, o.p, 0.85);
  }

  if (rand() >= dt * 0.62) return;
  c.socialCooldown = t + rn(4.5, 9.5);

  // Playfully tease a cat that is already rolling/napping nearby.
  if ((o.mode === 'roll' || o.mode === 'nap') && !o.partner && !o.place && near.dist < 1.1 && rand() < 0.32) {
    if (pair(c, 'tease', false)) return;
  }

  const canPair = near.dist < 1.15 && free(o) && !guardsRest(o) && autonomousAllowed(o) && !o.flock;
  const r = rand();
  if (canPair && c.habit === lively && r < 0.54) {
    pair(c, rand() < 0.48 ? 'pursue' : 'spar', false);
  } else if (canPair && (c.habit === laidBack || (c.needs?.affection || 0) > 0.45) && r < 0.46) {
    if (rand() < 0.35 && clear(c.p, 0.52, c)) act(c, 'roll', rn(10, 18));
    else pair(c, 'groom', false);
  } else if (canPair && r < 0.42) {
    pair(c, rand() < 0.58 ? 'spar' : 'pursue', false);
  } else if (c.mode === 'wait' || c.mode === 'sit') {
    if (rand() < 0.22 && clear(c.p, 0.52, c)) act(c, 'roll', rn(9, 16));
    else {
      c.heading = yaw(c.p, o.p);
      act(c, 'sniff', rn(1.1, 2.0));
    }
  }
}

// R06: Pose hook for tail attitude (upright friendly human tail vs. alert/swishing cat tail).
function socialTail(c, angle, tailYaw, tm, f, ctx) {
  if (
    inReplay(c) ||
    ctx.sleep ||
    ctx.rest ||
    ctx.lounge ||
    ctx.st?.body > 0.001 ||
    ctx.pw ||
    ctx.J ||
    ctx.tailShow > 0.005 ||
    ctx.low > 0.65
  ) {
    return { angle, yaw: tailYaw };
  }

  const h = (c.humanBlend || 0) * (1 - cl((c.curl || 0) + (c.sit || 0) * 0.7 + ctx.duel + ctx.aim));
  if (h > 0.005) {
    const humanAngle = 1.24 + 0.36 * sin(f * PI) - 0.18 * f * f;
    const humanYaw = 0.15 * sin(tm * 3.1 - 2.4 * f) * f;
    angle = mix(angle, humanAngle, h * 0.72);
    tailYaw = mix(tailYaw, humanYaw, h * 0.45);
  }

  const alert = (c.catBlend || 0) * (c.catAlert || 0) * (1 - cl((c.curl || 0) + (c.sit || 0) * 0.6));
  if (alert > 0.005) {
    const catAngle = 0.08 + 0.42 * sin(2.4 * f) - 0.35 * f;
    angle = mix(angle, catAngle, alert * 0.5);
    tailYaw += 0.56 * sin(tm * 4.8 - 3.6 * f) * f * alert;
  }

  return { angle, yaw: tailYaw };
}

// Helper: pick an unobstructed floor spot around an anchor point for flocking.
function pickFlockSpot(c, anchor, minR, maxR, avoidSteps = false) {
  const baseAngle = yaw(anchor, c.p);
  for (let i = 0; i < 16; i++) {
    const da = i === 0 ? 0 : (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.42;
    const dist = mix(minR, maxR, (i % 4) / 3);
    const q = within(ahead(anchor, baseAngle + da, dist));
    q.y = 0;
    if (range(q, anchor) < minR * 0.78) continue;
    if (!valid(q) || !clear(q, 0.36, c)) continue;
    if (avoidSteps) {
      if (range(q, platforms[0].base) < 0.55 || range(q, wallSteps[0].base) < 0.55) continue;
    }
    return q;
  }
  return null;
}

// R07: Gather up to 3 additional cats around the food bowl (up to 4 total including foodOwner).
function updateFoodFlock() {
  if (!food.visible) {
    for (let i = 0; i < cats.length; i++) {
      if (cats[i].flock?.kind === 'food') cats[i].flock = null;
    }
    return;
  }

  const flockers = [];
  for (let i = 0; i < cats.length; i++) {
    const c = cats[i];
    if (c.flock?.kind !== 'food') continue;
    if (
      t > c.flock.until ||
      c === foodOwner ||
      c.partner ||
      c.flight ||
      c.place ||
      c.den ||
      c.exit ||
      c === passenger ||
      !autonomousAllowed(c)
    ) {
      c.flock = null;
      continue;
    }
    flockers.push(c);
  }

  // Recruit nearby hungry / curious idle cats around the bowl.
  if (flockers.length < 3) {
    const candidates = [];
    for (let i = 0; i < cats.length; i++) {
      const c = cats[i];
      if (!socialCanAct(c) || c.flock || !FLOCK_IDLE_MODES.has(c.mode)) continue;
      const d = range(c.p, food.position);
      if (d > 3.6) continue;
      const hunger = c.needs?.hunger || 0.3;
      const curiosity = c.needs?.curiosity || 0.3;
      if (hunger < 0.22 && curiosity < 0.32 && d > 2.0) continue;
      candidates.push({ c, score: hunger * 1.4 + curiosity * 0.8 - d * 0.22 });
    }
    candidates.sort((a, b) => b.score - a.score);

    for (let i = 0; i < candidates.length && flockers.length < 3; i++) {
      const c = candidates[i].c;
      const q = pickFlockSpot(c, food.position, 0.48, 0.78, false);
      if (!q) continue;
      c.flock = { kind: 'food', target: food.position.clone(), arrived: false, until: t + 11 };
      go(c, q, 'walk');
      hear(c, food.position, 1.5);
      flockers.push(c);
    }
  }
}

// R07: Behavior contagion when a cat starts inspect / punch / stare / highNap / perch.
function updateContagion() {
  // Broadcast newly started interesting behaviors to nearby idle cats.
  const maxId = residents();
  for (let i = 0; i < cats.length; i++) {
    const leader = cats[i];
    if (leader.id >= maxId || !CONTAGION_MODES.has(leader.mode) || leader.mode === 'eat') continue;
    if (t - leader.since < 0.25) continue;

    const key = leader.mode + ':' + Math.round(leader.since * 10);
    if (leader.lastBroadcastKey === key) continue;
    leader.lastBroadcastKey = key;

    const isInspect = leader.mode === 'inspect' || leader.mode === 'punch';
    const isStare = leader.mode === 'stare';
    const isPerch = leader.mode === 'highNap' || leader.mode === 'perch';
    const anchor = isInspect && visitor.visible
      ? visitor.position.clone()
      : isStare && leader.gazeState?.starePoint
        ? leader.gazeState.starePoint.clone()
        : isPerch && leader.place?.base
          ? leader.place.base.clone()
          : V(leader.p.x, 0, leader.p.z);

    let recruited = 0;
    for (let j = 0; j < cats.length && recruited < 2; j++) {
      const o = cats[j];
      if (o === leader || !socialCanAct(o) || o.flock || t < (o.contagionUntil || 0)) continue;
      if (!FLOCK_IDLE_MODES.has(o.mode)) continue;
      const dist = isStare ? range(o.p, leader.p) : range(o.p, anchor);
      if (dist > 3.0) continue;

      const prob = 0.28 + 0.35 * (o.needs?.curiosity || 0.3) + (isPerch ? 0.18 * (o.needs?.sleep || 0.3) : 0);
      if (rand() >= prob) continue;

      o.contagionUntil = t + rn(12, 22);
      if (isStare) {
        const g = gazeState(o);
        g.starePoint = anchor.clone();
        g.boredom = 0;
        g.lockUntil = 0;
        g.lockStrength = 0;
        g.sameSince = t;
        o.heading = yaw(o.p, anchor);
        act(o, 'stare', rn(2.4, 4.0));
        if (rand() < 0.35 && t >= (o.voiceUntil || 0)) speak(o, 'chirp');
        recruited++;
      } else if (isInspect) {
        const q = pickFlockSpot(o, anchor, 0.65, 1.05, false);
        if (!q) continue;
        o.flock = { kind: 'watch', leader, target: anchor.clone(), arrived: false, until: t + 7.5 };
        go(o, q, 'walk');
        hear(o, anchor, 1.6);
        recruited++;
      } else if (isPerch) {
        const q = pickFlockSpot(o, anchor, 0.75, 1.3, true);
        if (!q) continue;
        o.flock = { kind: 'lounge', leader, target: leader.p.clone(), arrived: false, until: t + 9.0 };
        go(o, q, 'walk');
        hear(o, leader.p, 1.4);
        recruited++;
      }
    }
  }
}

// Called once per room simulation step from update(dt) (never called during replay recording).
function stepSocial(dt) {
  if (typeof review !== 'undefined' && review) return;
  if (t < socialScanAt && socialScanAt - t < 1) return;
  socialScanAt = t + 0.25;
  updateFoodFlock();
  updateContagion();
}
