// Local transforms take the common bind pose directly to each cat's current pose.
const unit = V(1, 1, 1),
  M = () => new T.Matrix4(),
  rot = (x = 0, y = 0, z = 0) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ'));
function pivot(out, base, dest, q, scale = unit) {
  out.compose(dest, q, scale);
  let e = out.elements,
    x = base.x,
    y = base.y,
    z = base.z;
  e[12] -= e[0] * x + e[4] * y + e[8] * z;
  e[13] -= e[1] * x + e[5] * y + e[9] * z;
  e[14] -= e[2] * x + e[6] * y + e[10] * z;
  return out;
}
function segment(out, a, b, A, B) {
  let d = b.clone().sub(a),
    e = B.clone().sub(A),
    ratio = e.length() / max(0.0001, d.length());
  let q = new T.Quaternion().setFromUnitVectors(d.normalize(), e.normalize());
  // Axial stretch only, so folding a leg does not narrow the muscle.
  let k = cl(ratio, 0.62, 1.34) - 1,
    { x, y, z } = d;
  let stretch = M().set(
    1 + k * x * x,
    k * x * y,
    k * x * z,
    0,
    k * y * x,
    1 + k * y * y,
    k * y * z,
    0,
    k * z * x,
    k * z * y,
    1 + k * z * z,
    0,
    0,
    0,
    0,
    1,
  );
  out.makeRotationFromQuaternion(q).multiply(stretch);
  out.setPosition(A.clone().sub(a.clone().applyMatrix4(out)));
}
function joint(a, b, l1, l2, sign, s) {
  let d = b.clone().sub(a),
    len = max(0.001, d.length());
  d.divideScalar(len);
  let axis = V(s * 0.095, 0, sign);
  axis.addScaledVector(d, -axis.dot(d)).normalize();
  let u = cl((l1 * l1 + len * len - l2 * l2) / (2 * len), 0.19 * len, len * 0.82);
  let h = sqrt(max(0.00002, l1 * l1 - u * u));
  return a.clone().addScaledVector(d, u).addScaledVector(axis, h);
}
const hump = (u) => sin(PI * cl(u)),
  sat = (x) => cl(x),
  mixVec = (a, b, t) => a.lerp(b, cl(t));
function spiral(z, x = 0, y = 0.086) {
  let theta = z / 0.108;
  return V(0.052 + (0.108 - x) * -cos(theta), y, (0.108 - x) * sin(theta));
}
function pose(c, dt) {
  let { m, mode, phase, turn, flight: j } = c,
    age = t - c.since,
    tm = t + c.offset,
    cyc = TAU * phase;
  if (!c.ground) strideTick(c, 0.016, 0);
  let sprint = sm(1.02, 1.51, c.actual / c.size),
    moving = cl(c.actual / 0.34),
    sleep = mode === 'nap' || mode === 'boxsleep' || (mode === 'boxout' && age < 0.28);
  function fade(key, v, rate = 7) {
    return (c[key] = damp(c[key] || 0, v, rate, dt));
  }
  let motion = fade('motion', moving, 12),
    curl = fade('curl', +sleep, 3.25),
    sit = fade('sit', +['sit', 'wash', 'groom', 'groomed'].includes(mode), 5.3);
  let pet = fade('happy', +(mode === 'pet' || mode === 'groomed'), 6),
    eat = fade('bend', mode === 'eat' ? 1 : mode === 'sniff' ? 1.15 : 0);
  let stretch = fade(
    'stretch',
    mode === 'stretch' ? sm(0, 0.78, age) * sm(c.timer, c.timer - 0.75, age) : 0,
    9,
  );
  let wash = fade('wash', +(mode === 'wash')),
    groom = fade('groom', +(mode === 'groom')),
    receive = fade('receive', +(mode === 'groomed'));
  let lick = 0.5 + 0.5 * sin(age * 10.6),
    bat = mode === 'bat' ? hump(age / 0.33) : 0;
  let spar = mode === 'spar',
    action = interaction(c, age),
    duel = fade('duel', action?.warn || 0, 14);
  let curiousPose = fade('interested', +(mode === 'punch'), 9),
    D = c.insideStep;
  let slap = action?.reach || 0,
    recoil = action?.flinch || 0,
    boxTilt = D ? hump((D.v - 0.19) / 0.53) : 0;
  let raise = action?.lift || 0;
  let stalking = mode === 'stalk',
    aim = fade('aim', +stalking, 9),
    wiggle = aim * sin(age * 21);
  let J = leapFrame(c),
    jump = J?.blend || 0;
  let leap = J ? hump(J.fly) : 0,
    charge = J?.compress || 0,
    land = 0,
    reach = 0,
    push = J?.push || 0;
  let tor = fade('tor', cl(turn, -1, 1), 9);
  let stride = motion * (1 - curl) * (1 - sit) * (1 - charge) * (1 - leap);
  let walkLoad = (1 - sprint) * stride * (1 - jump),
    frontBeat = cos(2 * (cyc - 0.36)),
    pelvisBeat = cos(2 * (cyc - 2.04));
  let bob =
    (0.0039 * frontBeat * (1 - sprint) + sprint * (0.014 * sin(cyc - 0.62) - 0.012 * cos(2 * cyc - 0.37))) *
    stride;
  let breath = sin(tm * (sleep ? 2.14 : 3.68)) * 0.0021,
    spineRun = cos(cyc - 1.94) * sprint * stride;
  let passing = cl(max(abs(c.side), abs(c.lane)) / 0.045);
  let drive = 0.011 * (1 - 0.59 * passing) * stride * sin(cyc + 1.26) + 0.007 * tor;
  let rear = V(
    -drive * 0.66 + 0.014 * wiggle,
    0.221 +
      0.009 * motion +
      breath +
      bob -
      0.134 * sit -
      0.124 * curl -
      0.031 * eat -
      0.065 * aim -
      0.094 * charge -
      0.048 * land +
      0.012 * stretch +
      0.019 * push,
    -0.129 - 0.023 * sit - 0.021 * spineRun,
  );
  let chest = V(
    drive * 0.52,
    0.214 +
      0.005 * motion +
      breath +
      bob -
      0.083 * eat -
      0.12 * curl -
      0.128 * stretch -
      0.112 * aim -
      0.102 * charge -
      0.101 * land +
      0.017 * duel +
      0.039 * recoil -
      0.011 * slap,
    0.115 - 0.064 * sit + 0.023 * spineRun + 0.004 * eat + 0.007 * stretch,
  );
  rear.y += walkLoad * (0.0046 * pelvisBeat - 0.0039 * frontBeat);
  chest.y += 0.004 * walkLoad;
  let tilt = 0;
  let plump = c.plump;
  if (D) {
    rear.y += 0.026 * hump((D.v - 0.28) / 0.51);
    chest.y += 0.023 * hump(D.v / 0.37) - 0.068 * boxTilt;
    chest.z -= 0.012 * boxTilt;
  }
  rear.y += 0.014 * duel - 0.029 * curiousPose - 0.04 * recoil - 0.018 * raise;
  chest.y += 0.013 * duel - 0.034 * curiousPose + 0.012 * raise;
  chest.z += -0.026 * duel - 0.03 * recoil + 0.043 * slap - 0.013 * raise;
  chest.x -= 0.024 * raise * (action?.paw || 0);
  rear.z -= 0.018 * duel + 0.024 * recoil;
  if (J) {
    rear.lerp(J.rear, jump);
    chest.lerp(J.front, jump);
  }
  let sideWeight = (1 - jump) * (1 - curl) * (1 - sit);
  rear.x += c.hipX * sideWeight;
  chest.x += c.shoulderX * sideWeight;
  let turnArc = c.arc * sideWeight;
  rear.z += 0.058 * turnArc * turnArc;
  chest.z -= 0.058 * turnArc * turnArc;
  let lean = atan2(rear.y - chest.y, chest.z - rear.z);
  let waist = V().lerpVectors(rear, chest, 0.5);
  waist.y +=
    0.012 +
    0.044 * duel +
    0.023 * boxTilt +
    0.024 * sit +
    0.013 * charge -
    0.012 * stretch -
    0.025 * spineRun;
  waist.x -= (c.hipX + c.shoulderX) * 0.39 * sideWeight;
  if (J) waist.y = mix(waist.y, (rear.y + chest.y) * 0.5 + J.arch, jump);
  for (let [i, z, y, p] of [
    [0, -0.129, 0.221, rear],
    [1, -0.007, 0.214, waist],
    [2, 0.115, 0.214, chest],
  ]) {
    mixVec(p, spiral(z, 0, i === 1 ? 0.087 : 0.094), curl);
    let yaw = mix((i - 1) * (0.19 * tor + 0.055 * sin(cyc) * stride * (1 - 0.57 * passing)), z / 0.108, curl);
    yaw +=
      i === 1
        ? turnArc
        : i === 0
          ? (-0.82 * c.hipX * sideWeight) / 0.129
          : (0.82 * c.shoulderX * sideWeight) / 0.115;
    let roll = -0.22 * turnArc + 0.039 * sin(cyc + i * 1.8) * stride + 0.089 * tor * motion;
    pivot(
      m[i],
      V(0, y, z),
      p,
      rot((lean + 0.11 * (i - 1) * (-spineRun + 0.9 * sit)) * (1 - curl), yaw, roll),
      V(
        1 - 0.044 * passing * sideWeight + breath * 2.8 + curl * 0.08 + plump * (i === 1 ? 0.39 : 0.22),
        1 + breath * 2.3 - 0.06 * curl + plump * (i === 1 ? 0.31 : 0.17),
        1 + 0.075 * spineRun,
      ),
    );
  }
  let gaze = mode === 'greet' || mode === 'pet' || mode === 'call',
    watch = stalking || mode === 'chase' || mode === 'bat' || mode === 'snack';
  let goalYaw = gaze
    ? cl(ang(camAngle - c.dir) - 0.08, -1.18, 1.18)
    : watch || mode === 'pursue' || mode === 'meet'
      ? cl(ang(c.heading - c.dir), -0.85, 0.85)
      : 0.33 * sin(tm * 1.06) * (1 - motion * 0.83) + 0.085 * sin(tm * 3) + 0.48 * tor;
  if (c.alertUntil > t && !gaze && !watch) goalYaw = cl(ang(yaw(c.p, c.alertPoint) - c.dir), -1.13, 1.13);
  if (action || D) goalYaw = 0;
  let look = fade(
    'look',
    goalYaw * (1 - cl(curl + aim + duel + stretch + wash + groom + receive + eat * 0.75)),
    8,
  );
  let pitch = fade(
    'pitch',
    (gaze ? -min(0.44, elev * 0.58 + 0.056 * sin(tm * 2)) : watch ? 0.36 : 0.04 + 0.06 * sin(tm * 2.15)) +
      0.66 * eat -
      0.25 * pet +
      0.12 * stretch +
      0.43 * wash +
      0.39 * groom +
      0.26 * receive -
      0.28 * aim +
      0.16 * duel -
      0.45 * recoil,
    9,
  );
  let hx =
    sin(tm * 1.72) * (mode === 'sniff' ? 0.026 : 0.003) + 0.032 * look + 0.018 * wash + 0.022 * receive;
  let hp = chest
    .clone()
    .add(
      V(
        hx,
        0.076 -
          0.021 * motion +
          0.022 * sit -
          0.083 * eat -
          0.034 * stretch -
          0.038 * aim -
          0.025 * charge +
          0.016 * pet -
          0.04 * wash -
          0.009 * wash * lick +
          0.013 * groom -
          0.013 * groom * lick -
          0.093 * receive +
          0.008 * leap,
        0.098 +
          0.039 * motion +
          0.025 * stretch +
          0.03 * aim +
          0.033 * eat -
          0.016 * sit +
          0.045 * groom -
          0.017 * receive -
          0.028 * duel +
          0.018 * leap -
          0.044 * recoil,
      ),
    );
  hp.y = max(
    0.068,
    hp.y -
      0.033 * tilt -
      0.024 * bat -
      bob * (0.68 + 0.32 * walkLoad) +
      walkLoad * (0.0032 * cos(2 * cyc - 1.7) + 0.001),
  );
  hp.z += 0.008 * slap;
  hp.z += walkLoad * (-0.009 + 0.0026 * sin(2 * cyc - 0.7));
  hp.z += 0.007 * curiousPose - 0.033 * slap * curiousPose - 0.006 * duel;
  hp.y += -0.029 * curiousPose + 0.009 * raise - 0.015 * duel - 0.015 * boxTilt;
  pitch +=
    walkLoad * (0.115 + 0.033 * sin(2 * cyc - 1.9)) +
    0.36 * curiousPose +
    0.38 * boxTilt -
    0.09 * duel -
    0.13 * slap;
  if (J) {
    hp.lerp(J.hp, jump);
    pitch = mix(pitch, J.pitch, jump);
    look *= 1 - jump;
  }
  mixVec(hp, spiral(0.225, 0.035, 0.084), curl);
  hp.x += (c.faceX - c.shoulderX) * sideWeight;
  hp.z -= 0.033 * turnArc ** 2;
  look = look * (1 - 0.67 * cl(abs(turnArc) * 6)) + 0.43 * turnArc;
  let headQ = rot(
    mix(pitch + 0.25 * tilt, 0.31, curl),
    mix(look + 0.18 * wash - 0.31 * receive, 2.79, curl),
    0.32 * (action?.tilt || 0) +
      0.04 * sin(1.6 * tm) +
      0.22 * pet * sin(4.3 * tm) +
      0.16 * wash -
      0.32 * receive +
      0.24 * curl,
  );
  c.head.copy(hp);
  m[39].compose(hp, headQ, V(0.926, 0.937, 0.956));
  let neckMid = V().lerpVectors(chest, hp, 0.516);
  neckMid.y += 0.01;
  // A second cervical influence follows the back of the skull during head turns.
  let headBack = V(0, 0.001, -0.009).applyQuaternion(headQ).add(hp);
  pivot(m[47], V(0, 0.289, 0.204), headBack, headQ, V(0.955, 0.953, 0.956));
  let dir = hp.clone().sub(chest).normalize();
  let nq = rot(-Math.asin(cl(dir.y, -1, 1)) + 0.56, atan2(dir.x, dir.z), 0);
  pivot(m[3], V(0, 0.257, 0.159), neckMid, nq, V(0.92, 0.947, cl(chest.distanceTo(hp) / 0.112, 0.81, 1.42)));
  if (t > c.blink) c.blink = t + rn(2.3, 6.9);
  let closed = max(
    sm(0.158, 0.024, abs(c.blink - t - 0.19)),
    pet * 0.96,
    curl,
    eat * 0.56,
    stretch * 0.81,
    wash * 0.69,
  );
  for (let i = 0; i < 2; i++) {
    let s = i ? 1 : -1,
      p = ears[i].position;
    pivot(
      m[40 + i],
      p,
      p,
      rot(
        -duel * 0.77,
        -s * (0.18 * sin(tm * 3 + i) + 0.72 * duel),
        -s * (0.085 + 0.21 * curl + 0.19 * pet + 0.94 * duel + 0.29 * pow(max(0, sin(tm * 3.2 + i)), 28)),
      ),
    ).premultiply(m[39]);
    p = eyes[i].position;
    pivot(
      m[42 + i],
      p,
      p.clone().add(V(0, 0, -0.015 * sm(0.71, 0.88, closed))),
      rot(),
      V(1, max(0.002, 1 - closed * 1.12), 1),
    ).premultiply(m[39]);
    pivot(m[44 + i], p, p, rot(), V(1, 1, 1).multiplyScalar(cl((closed - 0.71) * 5, 0.00001, 1))).premultiply(
      m[39],
    );
  }
  let lickAmount = cl((wash + groom) * sm(0.09, 0.86, lick) + eat * 0.35);
  pivot(
    m[46],
    tongue.position,
    V(0, -0.038 - 0.008 * lickAmount, 0.066 + 0.009 * lickAmount),
    rot(0.52),
    V(1, 1, 1).multiplyScalar(0.0001 + lickAmount),
  ).premultiply(m[39]);
  // Four beats at a walk, paired extension and suspension at a gallop.
  for (let l = 0; l < 4; l++) {
    let front = l < 2,
      s = l % 2 ? 1 : -1,
      b = 6 + l * 4,
      ref = joints[front ? 0 : 1].map((v) => V(s * v.x, v.y, v.z));
    let run = sprint > 0 ? gallopLeg(c, l) : null;
    let lift = run ? hump(run.u) * stride : 0,
      step = run ? run.p.z - ref[3].z : 0;
    let striking = front && action && s === action.paw,
      hit = striking ? slap : front && s === 1 ? bat : 0;
    let g = c.ground[l],
      foot = g.p.clone();
    if (run) foot.lerp(run.p, sprint);
    foot.x += s * (front ? -0.008 : 0.018) * sit + s * 0.017 * duel;

    foot.z +=
      (front ? -0.043 : 0.087) * sit +
      (front ? 0.144 : -0.018) * stretch +
      (front ? 0.05 : 0.043) * aim +
      (front ? 0.057 : 0.053) * charge +
      (front ? 0.026 : 0.053) * land;
    foot.z += front ? 0.037 * eat + 0.011 * duel - 0.021 * recoil : 0;
    if (front) {
      foot.z += 0.098 * bat * (hit > 0);
      foot.y += 0.039 * bat * (hit > 0);
      if (striking) {
        let x = action.toy
          ? 0.344 - 0.056 + 0.117 * sin(tipX)
          : cl(range(c.p, c.partner.p) / c.size - (0.211 * c.partner.size) / c.size, 0.278, 0.338);
        let height = action.toy
          ? 0.121 - 0.048 * abs(tipX)
          : cl((0.269 * c.partner.size) / c.size, 0.221, 0.306);
        foot.lerp(V(s * 0.082, action.toy ? 0.107 : 0.202, 0.148), raise);
        foot.lerp(V(action.toy ? s * 0.018 - 0.09 * sin(tipZ) : s * 0.022, height, x), slap);
      }
      if (s > 0) mixVec(foot, V(0.027, 0.156 - 0.011 * lick, 0.151), wash);
    }
    let ledge = D ? denLeg(c, l) : null;
    if (ledge) foot.copy(ledge.p);
    if (action?.toy && c.backoff > 0 && age > 1.15 && age < 2.29) {
      let off = front ? (s < 0 ? 0.016 : 0.085) : s > 0 ? 0.088 : 0;
      let early = cl((age - 1.178 - off) / 0.152),
        late = cl((age - 1.814 - off) / 0.226);
      foot.z += c.backstep - c.backoff * sm(0, 1, early) * (1 - sm(0, 1, late));
      foot.y += 0.023 * (hump(early) + hump(late));
    }
    let jumpLeg = J ? leapLeg(c, l, J) : null;
    if (J) {
      foot.copy(jumpLeg.toe);
      if (J.land) foot.lerp(V(g.p.x, foot.y, g.p.z), sm(0.16, 0.336, J.age));
    }
    mixVec(foot, spiral(front ? 0.147 : -0.023, s * 0.039 + 0.012, 0.002), curl);
    let pawPitch =
      mix(g.roll, run?.roll || 0, sprint) + 0.21 * leap - 0.17 * stretch * +front - 0.45 * slap * (hit > 0);
    if (ledge) pawPitch = ledge.roll;
    if (striking) pawPitch = 0.97 * action.curl - 0.28 * slap;
    if (J) pawPitch = mix(pawPitch, jumpLeg.roll, jump);
    let pawQ = rot(pawPitch, curl * (front ? 2.13 : 0.58) - tor * 0.08, s * 0.04);
    let toe = foot.add(V(0, 0.019, 0));
    toe.y += max(0, 0.024 * sin(pawPitch) - 0.006);
    let root = ref[0].clone().applyMatrix4(m[front ? 2 : 0]);
    let walkRoot = root.clone(),
      walk = walkJoints(c, l, toe, walkRoot, pawPitch, 0);
    if (front) {
      step = mix(cl(toe.z - 0.12, -0.12, 0.12), step, sprint);
      lift = mix(hump(g.swing), lift, sprint);
      root.y += 0.011 * lift - 0.003 * stride - 0.012 * stretch;
      root.z += step * 0.26 + 0.019 * reach + 0.024 * hit;
      let scap = V(s * 0.042, 0.257, 0.083),
        movingScap = scap.clone().applyMatrix4(m[2]);
      let bearing = cos(TAU * (g.phase - 0.331));
      movingScap.y += mix(0.018 * lift + 0.009 * motion, 0.004 + 0.0088 * bearing - 0.002 * lift, walkLoad);
      movingScap.z += step * mix(0.16, 0.094, walkLoad) + 0.012 * hit;
      pivot(m[4 + l], scap, movingScap, rot(lean * 0.41 - step * 2, 1.04 * curl, 0.074 * s));
    }
    let ankle, mid;
    if (front) {
      ankle = toe
        .clone()
        .add(V(0, 0.028, -0.008 - 0.021 * lift - 0.023 * stretch - 0.023 * hit).applyQuaternion(pawQ));
      mid = joint(root, ankle, 0.102, 0.091, -1, s);
      mid.lerp(
        V()
          .lerpVectors(root, ankle, 0.51)
          .add(V(s * 0.018, -0.004, -0.03)),
        cl(curl + stretch + aim + charge + eat * 0.92 + hit + wash),
      );
    } else {
      ankle = toe
        .clone()
        .add(
          V(
            0,
            0.068 - 0.049 * sit - 0.043 * aim - 0.048 * charge - 0.05 * land,
            -0.034 - 0.032 * sit - 0.031 * aim - 0.021 * charge - 0.024 * lift,
          ).applyQuaternion(pawQ),
        );
      mid = joint(root, ankle, 0.095, 0.111, 1, s);
      mid.lerp(
        V()
          .lerpVectors(root, ankle, 0.5)
          .add(V(s * 0.017, 0.047, 0.074)),
        cl(sit + charge + aim + land),
      );
    }
    if (run) {
      let u = run.u,
        fold = sm(0, 0.18, u) * sm(0.65, 0.4, u);
      let beta = front
        ? mix(cl(atan2(root.z - toe.z, root.y - toe.y), -1.28, 0.87) - 0.08, 1.32, fold)
        : cl(-0.348 - (0.85 * (toe.z + 0.117)) / 0.114, -1.32, 1.39);
      let len = front ? 0.039 : 0.079,
        ank = toe.clone().add(V(0, len * cos(beta), len * sin(beta)));
      let bend = joint(root, ank, front ? 0.098 : 0.101, front ? 0.106 : 0.111, front ? -1 : 1, s);
      if (front)
        bend.lerp(
          V()
            .lerpVectors(root, ank, 0.51)
            .add(V(s * 0.02, 0, -0.06)),
          fold,
        );
      ankle.lerp(ank, sprint);
      mid.lerp(bend, sprint);
    }
    if (striking && raise > 0) {
      ankle.lerp(toe.clone().add(V(0, 0.034 - 0.033 * slap, 0.012 - 0.052 * slap)), raise);
      mid.lerp(
        V()
          .lerpVectors(root, ankle, 0.46)
          .add(V(s * 0.034, -0.076 + 0.056 * slap, -0.035)),
        raise,
      );
    }
    let procedural =
      1 - cl(sprint + curl + sit + aim + stretch + eat + duel + bat + curiousPose + (j || D ? 1 : 0));
    root.lerp(walkRoot, procedural);
    ankle.lerp(walk.ankle, procedural);
    mid.lerp(walk.mid, procedural);
    if (J) {
      root.lerp(jumpLeg.root, jump);
      mid.lerp(jumpLeg.mid, jump);
      ankle.lerp(jumpLeg.ankle, jump);
    }
    ankle.lerp(spiral(front ? 0.102 : -0.135, s * 0.046, 0.04), curl);
    mid.lerp(spiral(front ? 0.047 : -0.04, s * 0.053, 0.079), curl);
    segment(m[b], ref[0], ref[1], root, mid);
    segment(m[b + 1], ref[1], ref[2], mid, ankle);
    segment(m[b + 2], ref[2], ref[3], ankle, toe);
    pivot(m[b + 3], ref[3], toe, pawQ);
    let sh = c.paws[l];
    sh.position.set(toe.x, 0.004, toe.z + 0.004);
    sh.material.opacity = 0.75 * cl(1 - (toe.y - 0.019) / 0.047);
  }
  let base = V(0, 0.019 + 0.221, -0.176).applyMatrix4(m[0]),
    trail = fade('trail', tor, 3.7),
    low = cl(curl + sit + aim + 0.6 * stretch);
  let tailLift = fade('tailLift', c.warnTail || 0, 9) * sideWeight * motion * (1 - sprint);
  for (let k = 0; k <= 16; k++) {
    let f = k / 16,
      angle =
        0.41 +
        1.31 * sin(2.87 * f) -
        motion * (0.44 + 0.27 * sin(tm * 0.76 + c.id) + 0.61 * sprint - 0.046 * sin(cyc - f * 4)) +
        0.082 * sin(tm * 1.64) +
        0.12 * pet;
    let yaw = 0.46 * sin(tm * 1.82 - 3.6 * f) + 0.83 * trail * f + 0.7 * f * f * sin(tm * 0.85) - 0.15;
    if (J)
      angle = mix(
        angle,
        -0.045 - 0.54 * J.push + 0.38 * J.fly + 0.17 * sin(f * 5 - J.fly * 4),
        J.bend ? sm(0, J.j.crouch * 0.92, J.age) : jump,
      );
    angle -= 0.76 * duel + 0.69 * curiousPose + 0.13 * leap + 0.13 * charge;
    angle = mix(angle, -1.11 * sm(0.39, 0.09, f) + 0.08 * sin(f * 7 + tm), low);
    yaw = mix(yaw, -3.86 * sm(0.01, 0.87, f) + 0.18 * sin(tm * 2.2) * f, low);
    angle = mix(angle, 1.12 + 0.49 * sin(f * PI), tailLift * 0.78);
    yaw -= turnArc * (0.84 - 0.56 * f);
    yaw += curiousPose * 0.66 * sin(tm * 6 - 4 * f) * f + duel * 0.55 * sin(tm * 5 - f * 2);
    yaw = mix(yaw, 1.6 + 2.93 * f, curl);
    let q = rot(angle, -yaw, 0);
    if (k) base.add(V(0, 0, -0.35 / 16).applyQuaternion(q));
    let ground = J && !J.air ? ((J.bend ? j.from.y : j.to.y) - c.p.y) / c.size : 0;
    base.y = max(0.021 + ground, base.y);
    pivot(m[22 + k], V(0, 0, -0.35 * f), base, q);
  }
  c.shadow.material.opacity = 0.43 + 0.23 * curl + 0.1 * aim;
}
