// A low side rest is the common entry and exit for the belly-up roll.
// Keep the movement in each cat's own frame, including the location of a sound.
function restFrame(c, age, dt) {
  const rolling = c.mode === 'roll';
  const active = rolling || c.mode === 'listen';
  if (!active && !(c.recline > 0.001)) return null;
  // Repeating the command while already lying down doesn't require standing up first.
  const target = active ? max(c.recline || 0, sm(0, 0.85, age)) * sm(c.timer, c.timer - 0.79, age) : 0;
  const back = rolling ? sm(0.92, 1.84, age) * sm(c.timer - 0.9, c.timer - 1.78, age) : 0;
  // A new action can interrupt the roll. Return via the flank before standing.
  const up = Math.max((c.rolling || 0) - 3.7 * dt, damp(c.rolling || 0, back, 15, dt));
  const down = max((c.recline || 0) - 3.9 * dt, damp(c.recline || 0, max(target, sm(0, 0.47, up)), 16, dt));
  c.rolling = up;
  c.recline = down;
  if (down < 0.001) return null;
  const side = c.id % 2 ? -1 : 1;
  const wave = (phase) => sin(4.24 * t + phase + c.offset) + 0.32 * sin(6.81 * t + phase);
  const hip = 1.48 + up * (1.53 + 0.38 * wave(-0.9));
  const shoulder = 1.17 + up * (1.89 + 0.5 * wave(0));
  const angle = [hip, (hip + shoulder) * 0.5, shoulder].map((v) => v * side);

  // One ear pinpoints a nearby disturbance before the cat lifts its head.
  const sound = c.alertUntil > t && c.alertPoint;
  const direction = sound
    ? cl(ang(yaw(c.p, c.alertPoint) - c.dir), -1.17, 1.17)
    : side * (age < 4.2 ? 0.84 : -0.65);
  const listen = (when) => sm(when, when + 0.12, age) * sm(when + 1.33, when + 0.88, age);
  const attention = active && !rolling ? (sound ? 1 : listen(1.52) + listen(4.5)) : 0;
  const ears = [-1, 1].map((s, i) => {
    const field = 'earFocus' + i;
    const focus = (c[field] = damp(c[field] || 0, attention * direction, s * direction > 0 ? 27 : 10, dt));
    return V(
      ((s === side ? 0.03 : 0.94) * up - 0.22 * abs(focus)) * down,
      0.94 * focus * down,
      (s * up * 0.08 + 0.27 * focus) * down,
    );
  });
  const lift = damp(c.listenLift || 0, attention, attention ? 4.5 : 2.8, dt);
  const look = damp(c.listenYaw || 0, direction * attention, 4.3, dt);
  c.listenLift = lift;
  c.listenYaw = look;
  const closed = down * mix(0.9 - 0.86 * lift, 0.98, up);
  return { angle, side, down, up, lift, look, ears, closed, wave, plump: c.plump, centers: [] };
}

function reclineSpine(r, i, p) {
  // Move the curved back over its contact patch. A fuller belly needs more clearance.
  const arc = r.angle[i];
  const floor = mix([0.079, 0.061, 0.071][i], [0.075, 0.074, 0.078][i], r.up) + 0.013 * r.plump;
  const drop = r.down * (2 - r.down);
  p.x = mix(p.x, -0.047 * arc + r.side * (i === 1 ? -0.012 : 0.006), r.down);
  p.y = mix(p.y, floor + 0.002 * sin(2.16 * t + i * 0.24) + (i === 2 ? r.lift * 0.017 : 0), drop);
  r.centers[i] = p;
}

function restHead(r, chest, hp, q) {
  const { down, up, side, lift, look } = r;
  const earHeight = 0.054 + 0.088 * lift + 0.002 * sin(2.2 * t);
  const chin = mix(earHeight, 0.066 + 0.004 * r.wave(0.14), up) + 0.018 * sin(up * PI);
  const lateral = side * mix(-0.008, 0.019 * r.wave(0.24), up) + 0.029 * look;
  hp.lerp(V(chest.x + lateral, chin, chest.z + 0.113 - 0.023 * lift), down);
  const yaw = mix(0.23 * side + 0.71 * look, side * (0.32 + 0.25 * r.wave(0.14)), up);
  const roll = mix(0.59 - 0.45 * lift, 2.46 + 0.22 * r.wave(0.38), up);
  // Interpolate in the side-lying frame first to keep the long return on the same side.
  q.slerp(rot(-0.23 - 0.5 * up, yaw, 0), down).multiply(rot(0, 0, side * roll * down));
}
function restNeck(r, dir, q) {
  const unroll = dir.clone().applyQuaternion(rot(0, 0, -r.angle[2]));
  const local = rot(0.61 - Math.asin(cl(unroll.y, -1, 1)), atan2(unroll.x, unroll.z));
  q.slerp(local, r.down).premultiply(rot(0, 0, r.angle[2] * r.down));
}

function restLeg(r, m, b, ref, front, s, root, mid, ankle, toe, pawQ) {
  const { down, up, side } = r;
  const index = front ? 2 : 0;
  const center = r.centers[index];
  const theta = r.angle[index] * down;
  const rotate = M().makeRotationZ(theta);
  const unroll = M().makeRotationZ(-theta);
  const outer = s === side;
  const motion = r.wave(s * 0.84 + (front ? 0 : 1.24)) * up;
  // Rest the lower limbs on the floor, folding the wrists and splaying the knees
  // as the belly turns up. Keep segments in the same frame to avoid a 180° twist.
  const fold = (point, x, y, z, h) => {
    point.lerp(
      V(s * x, y, z)
        .applyMatrix4(rotate)
        .add(center),
      down,
    );
    point.y = max(h, point.y);
    point.applyMatrix4(unroll);
  };
  fold(root, front ? 0.044 : 0.047, 0, 0, 0.025);
  if (front) {
    fold(mid, 0.046, -0.082 - 0.013 * motion, -0.04, 0.019);
    fold(ankle, 0.033 - 0.011 * up, -0.143 + 0.006 * motion, 0.036 - 0.018 * up, 0.016);
    fold(
      toe,
      0.027 - 0.005 * up,
      -0.156 + 0.008 * motion,
      0.072 - 0.086 * up - (outer ? 0.018 : 0) + 0.014 * motion,
      0.021,
    );
    const blade = V(s * 0.042, 0.257, 0.083);
    const target = blade.clone().applyMatrix4(m[2]);
    const scapula = m[s > 0 ? 5 : 4];
    const current = blade.clone().applyMatrix4(scapula);
    pivot(scapula, blade, current.lerp(target, down), rot(0, 0, theta));
  } else {
    fold(mid, 0.052 + 0.034 * up, -0.061 + 0.014 * motion, 0.067 + 0.015 * motion, 0.025);
    fold(
      ankle,
      mix(outer ? 0.004 : 0.047, 0.061, up),
      -0.114 + 0.017 * motion,
      -0.019 + 0.02 * motion,
      0.016,
    );
    fold(toe, mix(outer ? 0.001 : 0.042, 0.061, up), -0.18 + 0.022 * motion, 0.033 + 0.028 * motion, 0.021);
  }
  pawQ.slerp(rot(front ? 0.24 + up * 1.04 : 0.14, -s * 0.13), down);
  segment(m[b], ref[0], ref[1], root, mid);
  segment(m[b + 1], ref[1], ref[2], mid, ankle);
  segment(m[b + 2], ref[2], ref[3], ankle, toe);
  pivot(m[b + 3], ref[3], toe, pawQ);
  for (let i = 0; i < 4; i++) m[b + i].premultiply(rotate);
  toe.applyMatrix4(rotate);
}

function relaxedTail(rest, pleased, angle, yaw, tm, f) {
  // A slow sweep propagates from the base. The tip curls after a short pause.
  const phase = tm * 2.44 - 1.35 * f;
  const swing = 0.52 * sin(phase) + 0.15 * sin(phase * 1.64);
  const tip = sm(0.57, 1, f) * (0.5 + 0.5 * sin(3.08 * tm - 2.3 * f));
  const beat = sm(-0.34, 0.9, sin(tm * 1.89 - 2.25 * f));
  angle = mix(angle, 0.58 + 1.02 * sm(0, 0.6, f) - 0.92 * tip, pleased);
  yaw = mix(yaw, (0.21 + 0.91 * f) * swing - 0.6 * tip, pleased);
  if (rest) {
    const { down, side } = rest;
    const restYaw = side * (0.14 + 1.9 * sm(0.04, 0.9, f) + 0.59 * swing * f + 1.12 * tip * beat);
    angle = mix(angle, -0.73 * sm(0.36, 0.02, f) + 0.34 * tip * beat, down);
    yaw = mix(yaw, restYaw, down);
  }
  return { angle, yaw };
}
