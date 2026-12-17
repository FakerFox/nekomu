// The two volleys are shared by attacker, receiver and motion viewer.
// Change paw in the pause. Within a volley draw back to a guard, not the floor.
const sparDuration = 2.65;
const sparBeats = [
  { at: 1.20, lead: true,  hand: 1, kind: 'bat' },
  { at: 1.35, lead: false, hand: 1, kind: 'bat' },
  { at: 1.50, lead: true,  hand: 1, kind: 'poke' },
  { at: 1.95, lead: false, hand: -1, kind: 'poke' },
  { at: 2.08, lead: true,  hand: -1, kind: 'bat' },
  { at: 2.20, lead: false, hand: -1, kind: 'bat' },
  { at: 2.35, lead: true,  hand: -1, kind: 'bat' },
];

function sparAction(c, age, dt) {
  // Even on a slow render frame, show the instant of contact for both
  // cats once before the head recoils. Never stretch the simulation clock.
  const crossed = sparBeats.find(({ at }) => age >= at && age - min(dt, 0.091) < at);
  if (crossed) age = crossed.at;
  const action = { warn: restPulse(age, 0.02, 0.36, 2.4, sparDuration), lift: 0, reach: 0, flinch: 0 };
  for (const [i, beat] of sparBeats.entries()) {
    const a = age - beat.at;
    if (a < -0.20 || a > 0.20) continue;
    if (beat.lead !== !!c.lead) {
      if (a <= 0 || a >= 0.136) continue;
      action.flinch = restPulse(a, 0.017, 0.055, 0.064, 0.136);
      action.deflect = beat.kind === 'bat' && c.partner ? c.partner.sparPaw * beat.hand * action.flinch : 0;
      continue;
    }
    let lift = restPulse(a, -0.20, -0.066, 0.068, 0.18);
    if (a < 0 && sparBeats[i - 2]?.hand === beat.hand) lift = max(lift, 0.84 * sm(-0.20, -0.15, a));
    if (a > 0 && sparBeats[i + 2]?.hand === beat.hand) lift = max(lift, 0.84 * sm(0.20, 0.15, a));
    if (lift <= action.lift) continue;
    const swing = sm(beat.kind === 'bat' ? -0.035 : -0.041, 0, a);
    const follow = sm(0.013, 0.044, a);
    Object.assign(action, {
      paw: c.sparPaw * beat.hand, kind: beat.kind, lift, follow,
      wind: restPulse(a, -0.117, -0.045, 0, 0.061),
      reach: swing * sm(0.108, 0.013, a),
      drive: restPulse(a, -0.092, 0, 0.021, 0.115),
      curl: lift * (1 - swing) + 0.6 * lift * follow,
    });
  }
  return action;
}

// A short continuation of a completed exchange. Both cats use the same
// clock and centre line, even when the second cat is ticked first.
const wrestleDuration = 2.34;
function tryWrestle(a, b) {
  if (b.mode !== 'spar' || b.partner !== a || !isRival(a, b) ||
      [a, b].some((c) => c.foodFight || c.place || c.exit || c.flight || c.den || c.thunder)) return;
  if (!a.manualSpar && rand() >= 0.22) return;
  const lead = a.lead ? a : b, other = lead.partner;
  const center = lead.p.clone().lerp(other.p, lead.size / (lead.size + other.size));
  const axis = yaw(lead.p, other.p);
  const path = (c, side) => {
    const dir = c === lead ? axis : axis + PI;
    const at = (x, z) => ahead(ahead(center, dir, -z * c.size), dir - side * PI / 2, x * c.size);
    const points = [c.p.clone(), c === lead ? at(0.046, 0.15) : at(0.062, 0.174),
      c === lead ? at(0.078, 0.143) : at(0.076, 0.048), at(0, 0.37)];
    const [start, lock, down, away] = points;
    if (!points.every((p) => valid(p) && clear(p, 0.39, a, b)) ||
        !straightWalk(start, lock) || !straightWalk(lock, down) || !straightWalk(down, away)) return null;
    return { start, lock, down, away, dir };
  };
  for (const side of [lead.sparPaw, -lead.sparPaw]) {
    const first = path(lead, side), second = path(other, side);
    if (!first || !second) continue;
    a.wrestle = b.wrestle = { start: t, first, second, side };
    for (const c of [a, b]) {
      c.timer = t - c.since + wrestleDuration;
      c.heading = c.dir;
      c.speed = 0;
    }
    return;
  }
}

function moveWrestlers(lead, other) {
  const { first, second, side, start } = lead.wrestle;
  const u = t - start;
  // The front quarters go over first. The last kick launches the top cat
  // backwards while the lower cat is still getting its feet underneath.
  const close = sm(0.065, 0.255, u), fall = sm(0.32, 0.63, u);
  const roll = restPulse(u, 0.405, 0.705, 1.21, 1.57);
  const kick = (s, lag = 0) => {
    const beat = u - lag;
    return s === side
      ? max(restPulse(beat, 0.695, 0.76, 0.779, 0.89), restPulse(beat, 0.964, 1.035, 1.06, 1.15))
      : max(restPulse(beat, 0.82, 0.89, 0.907, 1.01), restPulse(beat, 1.105, 1.18, 1.215, 1.34));
  };
  const impact = max(kick(side, 0.033), kick(-side, 0.033));
  const heave = restPulse(u, 0.43, 0.63, 0.69, 0.84) + restPulse(u, 0.89, 0.98, 1, 1.18);
  const p = first.start.clone().lerp(first.lock, close).lerp(first.down, fall);
  const q = second.start.clone().lerp(second.lock, sm(0.125, 0.285, u)).lerp(second.down, fall);
  p.lerp(first.away, 0.072 * impact).lerp(first.away, sm(1.218, 1.51, u));
  q.lerp(second.away, sm(1.35, 1.705, u));
  // A third cat may have walked into the landing area during the hold.
  if (!clear(p, 0.29, lead, other) || !clear(q, 0.29, lead, other) ||
      !clear(first.away, 0.29, lead, other) || !clear(second.away, 0.29, lead, other)) {
    cancelPair(lead);
    act(lead, 'wait', 0.64);
    return;
  }
  lead.p.copy(p);
  other.p.copy(q);
  for (const c of [lead, other]) {
    const top = c === lead, path = top ? first : second;
    const down = top ? restPulse(u, 0.34, 0.63, 1.18, 1.415) : restPulse(u, 0.32, 0.61, 1.275, 1.58);
    const fold = top ? restPulse(u, 0.045, 0.215, 1.21, 1.49) : restPulse(u, 0.11, 0.27, 1.25, 1.61);
    const hop = top ? restPulse(u, 1.22, 1.34, 1.365, 1.50) : restPulse(u, 1.37, 1.565, 1.58, 1.7);
    const land = top ? restPulse(u, 1.43, 1.535, 1.56, 1.735) : restPulse(u, 1.61, 1.72, 1.75, 1.92);
    const brace = restPulse(u, 0, 0.068, 0.082, 0.19);
    const weight = restPulse(u, 0, 0.105, 1.74, 1.99);
    // Swing the haunches around the hold. Each cat turns through a different
    // angle, and the heavy push comes back out of the planted hind feet.
    const yawOffset = top ? down * (0.31 + 0.18 * heave - 0.16 * impact) : -roll * (0.43 - 0.15 * impact);
    c.root.rotation.y = c.heading = c.dir = path.dir + side * yawOffset;
    const recoil = top ? impact : 0;
    const jump = 0.039 * hop - 0.032 * brace - 0.04 * land;
    const hip = V(side * (top ? 0.003 * down : 0.021 * roll),
      mix(0.196 - 0.018 * fold, top ? 0.182 : 0.092 + 0.017 * c.plump, top ? down : roll) + jump,
      -0.126 + (top ? -0.015 * fold : 0.04 * roll));
    const chest = V(side * (top ? 0.009 : 0.021) * down,
      mix(0.215 + (top ? 0.091 : 0.064) * fold,
        top ? 0.163 - 0.024 * heave + 0.033 * recoil : 0.084 + 0.015 * c.plump, down) + jump,
      0.102 - 0.019 * recoil - 0.025 * hop);
    const waist = hip.clone().lerp(chest, 0.5);
    waist.x -= side * (top ? 0.019 : 0.037) * down;
    waist.y += 0.021 - (0.053 - 0.005 * c.plump) * (top ? 0 : roll);
    c.grip = { u, top, path, side, weight, fold, down, roll: top ? 0 : roll, hop, impact, kick, heave,
      hip, chest, spine: [hip, waist, chest] };
  }
  // Resolve both shoulders in the same tick before either skeleton is posed.
  for (const c of [lead, other]) {
    const o = c.partner;
    const local = (p) => p.sub(c.p).applyQuaternion(c.root.quaternion.clone().invert()).divideScalar(c.size);
    c.grip.target = local(o.grip.chest.clone().multiplyScalar(o.size).applyQuaternion(o.root.quaternion).add(o.p));
    c.grip.ratio = o.size / c.size;
    c.grip.coat = o.plump;
    const dir = c.grip.path.dir;
    c.grip.anchor = (point, x, z) => local(V(x, 0, z).multiplyScalar(c.size)
      .applyAxisAngle(V(0, 1, 0), dir).add(point));
  }
}

function wrestlingPose(c, dt) {
  const g = c.grip;
  if (!g) return null;
  // On recall, let go at once and unfold from the last supported pose.
  if (!c.wrestle) {
    g.weight = max(0, g.weight - 4.6 * dt);
    if (!g.weight) return (c.grip = null);
  }
  return g;
}

function wrestlingSpine(g, i, p, pitch, yaw, roll) {
  const { weight, side, down, u, top, hip, chest } = g;
  p.lerp(g.spine[i], weight);
  const angle = atan2(hip.y - chest.y, chest.z - hip.z);
  const turn = top ? (0.13 + 0.20 * g.heave - 0.11 * g.impact) * down :
    restPulse(u, 0.415 - 0.05 * i, 0.705 - 0.049 * i, 1.21 + 0.027 * i, 1.58 - i * 0.038) *
    (1.48 + 0.43 * g.impact + 0.15 * sin(21 * u - i));
  return {
    pitch: mix(pitch, angle + 0.13 * (i - 1) * (1 - down), weight),
    yaw: mix(yaw, side * (i - 1) * (top ? 0.21 : 0.4) * down, weight),
    roll: mix(roll, side * turn, weight),
  };
}

function wrestlingHead(g, hp, q) {
  const { weight, chest, top, side, roll, down, impact, fold, heave } = g;
  const tuck = top ? 0.014 + 0.009 * heave - 0.009 * impact : 0.026;
  const part = restPulse(g.u, 0.04, 0.145, 0.165, 0.27);
  hp.lerp(chest.clone().add(V(side * (tuck * down - 0.029 * fold - 0.019 * part),
    0.052 + (top ? 0.012 - 0.009 * heave + 0.013 * impact : -0.045) * down,
    0.099 - 0.019 * fold - 0.011 * part - 0.019 * g.hop + (top ? -0.008 : 0.021) * down)), weight);
  q.slerp(rot(0.18 + (top ? 0.54 + 0.21 * heave - 0.28 * impact : -0.51) * down,
    side * (0.84 * fold + (top ? 0.56 : 0.69) * down),
    side * (roll * 1.01 - 0.19 * impact)), weight);
}

function wrestlingLeg(g, front, s, root, mid, ankle, toe, pawQ) {
  const { weight, u, top, side, roll, down, target, ratio, hop, path, anchor } = g;
  const inside = s === side;
  const lift = hop * (front ? 0.048 : 0.036);
  if (front) {
    // The inside wrist hooks first. The standing cat then plants the
    // outside paw as a brace when the weight comes down.
    const hold = inside ? restPulse(u, 0.04, 0.24, 1.17, 1.387)
      : restPulse(u, 0.13, 0.31, top ? 0.375 : 1.12, top ? 0.64 : 1.37);
    const hook = V(-side * (0.058 + 0.009 * g.coat), inside ? 0.068 : -0.044, 0.022);
    if (inside) hook.lerp(top ? V(side * 0.018, 0.048, 0.014) : V(-side * 0.032, 0.054, 0.051), down);
    hook.multiplyScalar(ratio).add(target);
    const pad = anchor(path.start, s * 0.061, 0.133)
      .lerp(anchor(path.down, s * 0.038, 0.142), sm(0.17, 0.52, u))
      .lerp(V(s * 0.069, 0, 0.136), top ? sm(1.2, 1.42, u) : sm(1.401, 1.55, u));
    pad.y = 0.019 + lift;
    pad.lerp(hook, hold);
    pad.y += 0.056 * sin(PI * hold);
    const wrist = pad.clone().add(V(-side * 0.023 * hold, 0.035 - 0.028 * hold, -0.018));
    const reach = wrist.clone().sub(root);
    if (reach.length() > 0.198) {
      const shift = reach.clone().setLength(0.198).sub(reach);
      wrist.add(shift);
      pad.add(shift);
    }
    // Route the elbows outside the space between the two faces, including
    // during the turn when one shoulder is above the other.
    const bend = V(s * 0.54, -0.48, -1);
    if (inside && top) bend.set(-s * 0.12, -1, -0.54 + 0.72 * down);
    if (inside && !top) {
      bend.set(s * (0.36 - 1.2 * down), -0.96 + 1.3 * down * down, -0.47 + 0.53 * down);
      bend.z -= restPulse(u, 0.33, 0.425, 0.50, 0.64) + restPulse(u, 1.21, 1.30, 1.42, 1.60);
    }
    const elbow = limbPoint(root, wrist, 0.1, 0.099, bend);
    elbow.y = max(0.029, elbow.y);
    mid.lerp(elbow, weight);
    ankle.lerp(wrist, weight);
    toe.lerp(pad, weight);
    pawQ.slerp(rot(0.5 * hold, side * 0.88 * hold, side * 0.48 * roll), weight);
  } else {
    const kick = g.kick(s);
    // Push off the floor one foot at a time. Preserve the world-space
    // foothold as the upper cat pivots and takes the four impacts.
    const step = inside ? sm(0.215, 0.41, u) : sm(0.103, 0.245, u);
    const plant = top ? anchor(path.down, s * 0.071 - side * 0.033, -0.126)
      : anchor(path.lock, s * 0.071, -0.081);
    const pad = anchor(path.start, s * 0.065, -0.118)
      .lerp(plant, step)
      .lerp(V(s * 0.065, 0, -0.118), top ? sm(1.216, 1.37, u) : sm(1.28, 1.4, u));
    pad.y = 0.019 + lift + 0.029 * sin(PI * step);
    const heel = pad.clone().add(V(0, 0.059, -0.046));
    if (!top) {
      const tucked = g.hip.clone().add(V(side * 0.073, inside ? 0.047 : -0.028, 0.021));
      const hit = target.clone().add(V(-side * ((inside ? 0.056 : 0.064) + 0.01 * g.coat),
        inside ? -0.011 : -0.037, inside ? -0.004 : -0.021).multiplyScalar(ratio));
      tucked.lerp(hit, kick);
      const leg = tucked.sub(root);
      leg.clampLength(0.086, 0.244);
      tucked.add(root);
      // Keep the lower foot loaded until the cat rolls onto its flank.
      const free = sm(inside ? 0.04 : 0.42, 1, roll);
      pad.lerp(tucked, free);
      const axis = V(0, -0.79, 0.61).lerp(V(side * 0.73, 0.18, 0.69), free);
      heel.copy(pad).sub(axis.setLength(hindLengths.metatarsus));
    }
    const knee = limbPoint(root, heel, hindLengths.femur, hindLengths.shank, V(s * 0.25, 0.24 - 0.85 * roll, 1));
    knee.y = max(0.036, knee.y);
    mid.lerp(knee, weight);
    ankle.lerp(heel, weight);
    toe.lerp(pad, weight);
    pawQ.slerp(rot(-0.2 * roll, side * 0.86 * roll, side * 1.3 * roll), weight);
  }
}
