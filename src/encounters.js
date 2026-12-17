// The two cats share one timeline. Sample the details once per encounter,
// then check the current floor and the partner again before changing roles.
function planGroom(giver, receiver, returning) {
  const draw = motionRandom(giver);
  const energy = gestureEnergy(giver);
  const trust = cl(catAffinity(giver, receiver));
  const affection = receiver.needs?.affection ?? 0.3;
  const demo = inReplay(giver);
  const side = demo ? 1 : choosePaw(giver, 0, draw);
  const count = demo ? 6 : (returning ? 3 : 4) + Math.round(draw(0, 2) + trust + energy);
  const split = demo ? 3 : Math.floor(count * draw(0.42, 0.68));
  const beats = [];
  let at = 0.48, pause;
  for (let i = 0; i < count; i++) {
    if (i === split) {
      pause = at;
      at += demo ? 0.53 : draw(0.31, 0.74);
    }
    const span = demo ? 0.51 : draw(0.51, 0.68) - 0.15 * energy;
    beats.push({ at, span });
    at += span;
  }
  return {
    beats, side, pause, resume: beats[split].at, returning,
    duration: demo ? 4.44 : at + 0.34,
    switchCheek: demo || draw() < 0.48 + 0.28 * trust,
    reciprocate: !demo && !returning && trust > 0.18 && !isAloof(receiver) &&
      draw() < 0.1 + 0.52 * trust + 0.21 * affection,
  };
}

function startGroom(giver, receiver, returning = false) {
  const plan = planGroom(giver, receiver, returning);
  for (const c of [giver, receiver]) {
    c.groomPlan = plan;
    c.lead = c === giver;
    act(c, c.lead ? 'groom' : 'groomed', plan.duration);
  }
}

function groomFrame(c, age) {
  const plan = c.groomPlan;
  if (!plan || (c.mode !== 'groom' && c.mode !== 'groomed')) return null;
  const { beats, side, pause, resume, duration } = plan;
  const beat = beats.find(b => age >= b.at && age < b.at + b.span);
  const lick = beat ? hump((age - beat.at) / beat.span) ** 2 : 0;
  const ease = restPulse(age, 0, 0.49, duration - 0.34, duration);
  const rest = restPulse(age, pause - 0.06, pause + 0.15, resume - 0.11, resume + 0.09);
  const cheek = side * ease * (plan.switchCheek ? 1 - 2 * sm(pause, resume, age) : 1);
  // The receiver settles into the contact over several strokes, then
  // lingers even when the other cat pauses or changes sides.
  const relax = sm(0.54, min(2.45, duration * 0.66), age);
  const lean = side * sm(0.24, min(1.86, duration * 0.55), age) *
    (plan.switchCheek ? 1 - 1.55 * sm(pause - 0.25, min(duration, resume + 1.06), age) : 1);
  return { lick, rest, cheek, ease, relax, lean };
}

// Aim the fully extended tongue at the sloping forehead in the partner's
// head frame. The tongue retracts independently between strokes.
function groomContact(c, frame, hp, q, weight) {
  const other = c.partner;
  const y = 0.039 + 0.006 * frame.lick;
  const target = V(0.016 * frame.cheek, y, 0.035 - 0.005 * frame.lick)
    .applyMatrix4(other.m[39]).multiplyScalar(other.size).applyQuaternion(other.root.quaternion).add(other.p)
    .sub(c.p).applyAxisAngle(V(0, 1, 0), -c.dir).divideScalar(c.size);
  const offset = target.sub(fullLapTip.clone().applyQuaternion(q)).sub(hp);
  hp.addScaledVector(offset.clampLength(0, 0.052), weight * frame.ease * (1 - frame.rest));
}

function gentleVisit(host) {
  return host.quietNap || roomActivity === 'quiet' || isAloof(host);
}

// Pick a tactic before walking up. A cautious cat needs space to turn
// away on its supporting side, not just room for an outstretched paw.
function teaseStyle(visitor, host, draw) {
  if (inReplay(visitor)) return review?.clip?.tactic ?? 'tap';
  if (gentleVisit(host) || isBonded(visitor, host)) return 'tap';
  const energy = gestureEnergy(visitor);
  const wary = max(0, -catAffinity(visitor, host));
  const bold = visitor.habit === lively || habitKey(visitor) === 'explorer';
  const burst = 0.035 + 0.16 * energy + (bold ? 0.16 : 0) + 0.13 * wary;
  const cautious = 0.09 + 0.17 * (1 - energy) + 0.21 * wary + 0.08 * (visitor.needs?.curiosity ?? 0);
  const roll = draw();
  return roll < burst ? 'burst' : roll < burst + cautious ? 'tiptoe' : 'tap';
}

function teaseExitFree(from, exit, visitor, host) {
  return valid(exit) && straightWalk(from, exit) && clear(exit, 0.36, visitor, host) &&
    clear(from.clone().lerp(exit, 0.5), 0.3, visitor, host);
}

// Ordinary taps leave a pause to reconsider. A flurry is one provocation:
// the host wakes once and swats back as the last stroke is coming in.
function planTease(visitor, host) {
  const draw = motionRandom(visitor);
  const demo = inReplay(visitor), story = demo && review?.kind === 'spat';
  const energy = gestureEnergy(visitor);
  const affinity = catAffinity(visitor, host);
  const playful = visitor.habit === lively || habitKey(visitor) === 'explorer';
  const persistence = cl(0.05 + 0.39 * energy + 0.21 * (visitor.needs?.curiosity ?? 0.3) +
    (playful ? 0.25 : 0) - 0.15 * max(0, affinity), 0.06, 0.88);
  const protectedRest = gentleVisit(host);
  const remaining = host.since + host.timer - t;
  const approach = visitor.teaseApproach;
  const style = !demo && (protectedRest || isBonded(visitor, host)) ? 'tap' : approach?.style ?? 'tap';
  if (style === 'tiptoe') {
    const touch = demo ? 1.04 : draw(0.86, 1.24);
    return { style, taps: [{ at: touch, paw: visitor.sparPaw }], duration: touch + 0.64,
      outcome: 'leave', contact: approach.contact, exit: approach.exit };
  }
  const burst = style === 'burst';
  let count = 1;
  if (burst) count = demo ? 4 : 3 + Math.floor(draw(0, 1.8 + 1.2 * energy));
  else if (story) count = 3;
  else if (!demo && !protectedRest && remaining > 4.7 && draw() < persistence) {
    count = remaining > 6.6 && draw() < 0.75 * persistence ? 3 : 2;
  }
  const irritation = cl(0.22 + 0.27 * (min(3, count) - 2) + (burst ? 0.12 : 0) - 0.47 * affinity +
    0.21 * gestureEnergy(host) + (host.habit === laidBack ? -0.13 : 0));
  let outcome = 'leave';
  if (demo && burst) outcome = 'flee';
  else if (story) outcome = 'fight';
  else if (count > 1 && !isBonded(visitor, host) && draw() < irritation) {
    outcome = 'flee';
    if (draw() < 0.42 + 0.47 * irritation) {
      outcome = irritation > 0.57 && draw() < 0.66 * irritation ? 'fight' : 'chase';
    }
  }
  const taps = [];
  let at = 0, paw = visitor.sparPaw;
  for (let i = 0; i < count; i++) {
    if (burst) {
      at += i === 0 ? 0.26 : demo ? 0.21 : draw(0.215, 0.27) - 0.048 * energy;
      taps.push({ at, paw });
      continue;
    }
    if (i) {
      at += demo ? 0.28 : draw(0.17, 0.66);
      if (demo || draw() < 0.48) paw = -paw;
    }
    const last = i === count - 1;
    const span = demo ? 1.4 - 0.1 * i : draw(1.32, 1.5) - 0.11 * energy - 0.08 * i;
    taps.push({ at, span, paw, reply: last ? 1 : 0.48 + 0.18 * i, angry: last && outcome !== 'leave' });
    at += span;
  }
  let escape;
  if (outcome === 'chase' || outcome === 'fight') {
    const side = demo ? 1 : choosePaw(visitor, 0, draw);
    escape = demo ? { angle: 0.15, side, length: 2.36, dash: 1.54, follow: 1.96, delay: 0.35, glance: 0.56 }
      : { angle: side * draw(0.08, 0.54), side, length: draw(1.95, 3.18),
        dash: 1.36 + 0.39 * energy, follow: 1.56 + 0.5 * irritation, delay: draw(0.27, 0.53),
        glance: draw() < 0.67 ? draw(0.64, 1.04) : null };
  }
  let exit;
  if (burst && outcome === 'flee') {
    const goal = ahead(visitor.p, yaw(host.p, visitor.p) + paw * 0.74, 1.6);
    if (teaseExitFree(visitor.p, goal, visitor, host)) exit = goal;
  }
  return { style, taps, outcome, duration: burst ? at + 0.68 : at, escape, exit, contact: approach?.contact };
}

function startTease(c, host) {
  act(c, 'tease');
  c.visitPlan = planTease(c, host);
  if (c.visitPlan.style !== 'tap') {
    // The exposed paw can drift during the approach. Aim once at the
    // resting wrist, never track it into the air when it strikes back.
    const s = restingPaw(host);
    const paw = V(s * 0.044, 0.019, 0.127).applyMatrix4(host.m[s > 0 ? 13 : 9])
      .multiplyScalar(host.size).applyQuaternion(host.root.quaternion).add(host.p);
    const contact = c.visitPlan.contact;
    const offset = paw.sub(contact);
    contact.y = cl(offset.y, 0.024, 0.115) + 0.044;
    offset.y = 0;
    contact.add(offset.clampLength(0, 0.063 * c.size));
  }
  c.teaseApproach = null;
  c.timer = c.visitPlan.duration;
  host.quietUntil = t + c.timer + rn(11, 23);
}

function teaseFrame(visitor, age) {
  const plan = visitor.visitPlan;
  if (plan?.style === 'burst' || plan?.style === 'tiptoe') {
    const { taps, contact } = plan, paw = taps[0].paw;
    const wary = plan.style === 'tiptoe', last = taps.at(-1).at, u = age - last;
    const lift = restPulse(age, wary ? 0.22 : 0.01, wary ? 0.66 : 0.17, last + 0.14, last + 0.38);
    let reach = 0;
    if (wary) reach = restPulse(u, -0.53, -0.02, 0.07, 0.23);
    else for (const tap of taps) reach = max(reach, restPulse(age - tap.at, -0.09, -0.014, 0.016, 0.097));
    const angry = plan.outcome !== 'leave' && u > -0.22;
    const swat = wary ? restPulse(u, 0.085, 0.27, 0.31, 0.57)
      : max(restPulse(u, -0.12, 0.07, 0.11, 0.32), angry ? restPulse(u, 0.18, 0.34, 0.38, 0.61) : 0);
    const wake = restPulse(age, taps[0].at - 0.08, taps[0].at + 0.19, last + 0.39, plan.duration);
    const flinch = restPulse(u, wary ? 0.035 : -0.015, 0.18, 0.33, 0.64);
    const coil = restPulse(age, 0, wary ? 0.52 : 0.18, last + 0.22, plan.duration);
    return { kind: 'probe', paw, lift, reach, contact, wary, coil, flinch, swat, wake, angry,
      curl: lift * (1 - reach) * (wary ? 0.55 : 0.86), drive: reach * (wary ? 0.7 : 0.31),
      pitch: 0.54 - 0.32 * flinch,
      gaze: paw * (wary ? 0.26 * coil - 0.69 * sm(0.1, 0.4, u) : 0.06 * coil),
      tilt: -paw * coil * (wary ? 0.47 : 0.22) };
  }
  const tap = plan?.taps.findLast(b => age >= b.at);
  const u = tap ? (age - tap.at) * 1.4 / tap.span : age;
  const angry = tap?.angry;
  const swat = angry ? max(restPulse(u, 0.48, 0.65, 0.69, 0.91), restPulse(u, 0.83, 0.98, 1.01, 1.26))
    : restPulse(u, 0.53, 0.78, 0.81, 1.09) * (tap?.reply ?? 1);
  const wake = restPulse(u, 0.31, 0.61, angry ? 1.17 : 0.96, 1.39);
  const lift = restPulse(u, 0.09, 0.34, 0.77, 1.01);
  const reach = restPulse(u, 0.29, 0.51, 0.67, 0.88);
  const flinch = angry ? restPulse(u, 0.61, 0.75, 1.1, 1.39) * (0.72 + 0.42 * swat)
    : restPulse(u, 0.75, 0.89, 1.03, 1.38) * (tap?.reply ?? 1);
  return { paw: tap?.paw ?? visitor.sparPaw, kind: 'probe', lift, reach, curl: lift - reach,
    flinch, pitch: 0.55 - 0.33 * flinch, swat, wake, angry };
}

function finishTease(visitor, host) {
  const { outcome, escape, exit } = visitor.visitPlan;
  visitor.visitPlan = null;
  const away = yaw(host.p, visitor.p);
  if (escape && (roomActivity !== 'quiet' || inReplay(visitor))) {
    const goal = pursuitGoal(host, visitor, escape);
    if (goal && range(goal, visitor.p) > 1.1 && straightWalk(host.p, visitor.p)) {
      host.social = visitor.social = 'pursue';
      host.lead = true;
      visitor.lead = false;
      host.pursuit = visitor.pursuit = { legs: [escape], index: 0, start: t, since: t,
        outcome, from: visitor.p.clone() };
      go(visitor, goal, 'flee');
      go(host, visitor.p, 'pursue');
      return;
    }
  }
  cancelPair(visitor);
  if (exit && teaseExitFree(visitor.p, exit, visitor, host)) return go(visitor, exit, 'flee');
  const flee = outcome !== 'leave' || !!exit;
  go(visitor, choose(visitor, flee ? 2.1 : 1.25, away, 0.43), flee ? 'flee' : 'walk');
}

function catchVisitor(host, visitor, plan) {
  if (plan.outcome !== 'fight' || t - plan.start < 0.85 || range(plan.from, visitor.p) < 0.95 ||
      range(host.p, visitor.p) > 0.8 || !straightWalk(host.p, visitor.p)) return;
  // Let the runner brake and turn in place. Meeting at the midpoint
  // would send the pursuing cat back past its own stopping point.
  const axis = yaw(host.p, visitor.p);
  const stop = ahead(visitor.p, axis, 0.065 * visitor.speed);
  const spots = [ahead(stop, axis + PI, 0.258 * (host.size + visitor.size)), stop];
  if (!spots.every(p => valid(p) && clear(p, 0.37, host, visitor)) ||
      !straightWalk(host.p, stop)) return;
  for (const [i, c] of [host, visitor].entries()) {
    c.pursuit = null;
    c.social = 'spar';
    c.sparPaw = choosePaw(c, 0);
    c.retaliating = true;
    go(c, spots[i], 'meet');
  }
}
