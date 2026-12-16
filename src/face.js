const head = new T.Group(),
  wave = (v) => sm(0.22, 0.87, cos(v));
const eyeX = 0.0238,
  eyeY = 0.002;
function facePaint({ x, y, z }) {
  let a = abs(x),
    e = hypot((a - eyeX) / 0.015, (y - eyeY - (a - eyeX) * 0.12) / 0.0115);
  let white = sm(-0.016, -0.029, y + 0.42 * a - 0.014 * sm(0.03, 0.066, z)) * sm(-0.034, 0.022, z);
  white = max(white, sm(0.011, 0.003, a + y * 0.4 + 0.001 * sin(y * 340)) * sm(0.032, 0.046, z));
  let brow = sm(0.009, 0.022, y) * wave(a * 390 + sin(y * 140) * 0.69 + sin(z * 230) * 0.24 + 2.6);
  let cheek = sm(0.029, 0.046, a) * sm(0.024, 0.004, y) * wave(y * 402 + z * 99 + sin(z * 120) * 0.48);
  let eyeliner =
    sm(0.003, 0.007, y) * sm(0.027, 0.038, a) * sm(0.006, 0, abs(y - 0.007 - (a - 0.037) * 0.54));
  if (z > 0.03) {
    white = max(white, sm(1.32, 0.77, hypot((a - 0.01) / 0.019, (y + 0.027) / 0.015)));
  }
  let c = ginger(0.86 * brow + 0.85 * cheek + eyeliner, white, sm(0.025, -0.026, y) * 0.65);
  if (z > 0.023) {
    c.lerp(ivory, 0.37 * sm(1.43, 1.02, e));
    c.lerp(C(0x85452b), 0.1 * sm(1.12, 0.94, e));
  }
  return c;
}

// The bridge, whisker pads and chin share the head surface. Sample that
// same profile for the lip seam and whisker roots, including in side views.
function muzzleDepth(a, y) {
  const bridge = sm(0.017, -0.021, y) * sm(0.021, 0.002, a);
  const pad = sm(1.32, 0, hypot((a - 0.011) / 0.021, (y + 0.025) / 0.016));
  const chin = sm(1.1, 0, hypot(a / 0.025, (y + 0.039) / 0.014));
  return 0.056 - 8 * a * a + 0.0085 * bridge + 0.0135 * pad + 0.0085 * chin - 0.006 * sm(-0.028, -0.045, y);
}
fur(
  head,
  [
    // Close the underside of the jaw. A rolled head exposes this pole.
    [-0.054, 0, 0, 0.022],
    [-0.053, 0.009, 0.013, 0.022],
    [-0.049, 0.033, 0.036, 0.014],
    [-0.037, 0.052, 0.05, 0.008],
    [-0.019, 0.064, 0.056, 0.001],
    [0, 0.064, 0.055, 0],
    [0.021, 0.06, 0.052, -0.003],
    [0.038, 0.05, 0.045, -0.007],
    [0.051, 0.031, 0.031, -0.01],
    [0.056, 0, 0, -0.011],
  ],
  facePaint,
  24700,
  0.0078,
  'face',
  144,
  90,
  (q) => {
    const a = abs(q.x), y = q.y;
    const muzzle = sm(0.024, 0.045, q.z) * sm(0.04, 0.026, a) * sm(0.013, -0.009, y) * sm(-0.053, -0.046, y);
    q.z = mix(q.z, muzzleDepth(a, y), muzzle);
    q.z -= 0.00165 * sm(0.02, 0.04, q.z) * sm(0.017, 0, hypot(a - eyeX, y - eyeY));
  },
);
const eyes = [],
  lids = [],
  ears = [],
  ink = mat(0x301c17),
  lip = mat(0x643a31),
  shine = new T.MeshBasicMaterial({ color: 0xffffff }),
  whisker = new T.MeshBasicMaterial({ color: 0xfff9e5, transparent: true, opacity: 0.76 });

// Rings from the pupil to the lid form a single cornea. Only the inner
// rings move with the pupil, so dilation cannot expose a gap or a second edge.
function makeEye(s) {
  const eye = group(head, s * eyeX, eyeY, 0.04965);
  eye.rotation.y = s * 0.455;
  eye.scale.y = 0.915;
  eyes.push(eye);
  const rings = [
    // horizontal radius, vertical radius, depth, colour
    [0, 0, 0.0037, 0x0c0e14],
    [0.0046, 0.0047, 0.0032, 0x0b0d12],
    [0.00787, 0.00769, 0.00255, 0x100f14],
    [0.00807, 0.00785, 0.0025, 0x806436],
    [0.00825, 0.008, 0.00245, 0xefcd71],
    [0.0133, 0.01045, 0.00145, 0xadb968],
    [0.01368, 0.0107, 0.0012, 0x687951],
    [0.01395, 0.01099, 0.00095, 0x37422b],
    [0.01415, 0.0112, 0.0009, 0x261614],
    [0.01493, 0.0119, 0.00035, 0x301c19],
    [0.01545, 0.01233, -0.002, 0x492625],
  ];
  const pupilRings = 5,
    segments = 96,
    lens = new T.RingGeometry(0, 1, segments, rings.length - 1),
    colors = [];
  for (let [i, [rx, ry, z, tint]] of rings.entries()) {
    // The lower lid stays round while the upper lid tapers towards both corners.
    const pupil = i < pupilRings;
    for (let j = 0; j <= segments; j++) {
      const angle = (j * TAU) / segments,
        x = cos(angle),
        y = sin(angle),
        h = pupil ? y : y * (1 - (y > 0 ? 0.16 : 0.04) * x * x) + s * x * 0.1;
      const k = i * (segments + 1) + j;
      lens.attributes.position.setXYZ(k, rx * x, ry * h, z - (pupil ? 0 : 0.00043 * x * x + 0.00125 * y));
      const c = C(tint);
      if (i >= 3 && i <= 7) {
        const fiber = 1 + 0.09 * sin(angle * 43) + 0.06 * sin(angle * 29 + i);
        c.multiplyScalar(fiber * (1.17 - 1.12 * sm(-0.68, 0.93, y)));
      }
      if (i <= 6) c.lerp(C(0x6c8fb1), 0.21 * sm(-0.001, 0.005, ry * h) * sm(0.0105, 0.006, ry * h));
      colors.push(c.r, c.g, c.b);
    }
  }
  attr(lens, 'color', colors);
  lens.computeVertexNormals();
  lens.userData.pupilCount = pupilRings * (segments + 1);
  mesh(eye, lens, ink);
  oval(eye, shine, -0.00365, 0.00455, 0.00326, 0.00205, 0.0019, 0.00052, false);
  oval(eye, shine, -0.0007, 0.0053, 0.00335, 0.0007, 0.00074, 0.00024, false);
  const lid = line(
    eye,
    ink,
    [
      V(-s * 0.014, -0.0014, 0.0008),
      V(-s * 0.007, 0.0004, 0.0022),
      V(0, 0.0012, 0.0027),
      V(s * 0.007, 0.001, 0.0022),
      V(s * 0.014, 0.0001, 0.0007),
    ],
    0.00064,
  );
  lids.push(lid);
}
for (let s of [-1, 1]) {
  let ear = group(head, s * 0.042, 0.028, -0.009);
  ears.push(ear);
  ear.rotation.y = s * 0.46;
  ear.rotation.x = -0.18;
  fur(
    ear,
    [
      [-0.009, 0.026, 0.021, 0, 0],
      [0.004, 0.029, 0.021, 0, 0],
      [0.022, 0.021, 0.016, 0, s * 0.005],
      [0.042, 0.012, 0.01, 0, s * 0.012],
      [0.058, 0.004, 0.004, 0, s * 0.018],
      [0.06, 0, 0, 0, s * 0.019],
    ],
    (q, u, t) => {
      let f = sm(0.41, 0.65, cos(u)) * sm(0.11, 0.4, t) * sm(0.94, 0.73, t);
      return ginger(0.12, 0.15)
        .lerp(ivory, sm(0.16, 0.45, cos(u)) * 0.86)
        .lerp(C(0xe08f80), f)
        .multiplyScalar(0.72 + 0.32 * t);
    },
    2500,
    0.005,
    'ear',
    48,
    30,
    (q, u, t) => (q.z -= 0.016 * sm(0.14, 0.98, cos(u)) * sin(t * PI)),
  );
  makeEye(s);
  const onPad = (a, y) => V(s * a, y, muzzleDepth(a, y) + 0.00025);
  for (let j = 0; j < 11; j++) {
    const row = Math.floor(j / 3), col = j % 3;
    const a = 0.0106 + col * 0.0052 + 0.0014 * (row % 2) + rn(-0.0006, 0.0006),
      y = -0.0204 - row * 0.0028 + 0.00115 * col + rn(-0.00025, 0.00025),
      root = onPad(a, y);
    oval(head, 0xb2876a, root.x, root.y, root.z, 0.00059, 0.00043, 0.0004, false);
    const lift = (3.3 - row * 3 + col) * 0.0028 + rn(-0.001, 0.001);
    line(
      head,
      whisker,
      [
        root,
        V(s * 0.04, y + lift * 0.31, 0.078 - col * 0.0025),
        V(s * 0.079, y + lift, 0.072 - col * 0.003),
        V(s * rn(0.098, 0.119), y + 1.7 * lift - 0.01, rn(0.045, 0.063) - col * 0.005),
      ],
      rn(0.000085, 0.000148),
    );
  }
  for (let j = 0; j < 4; j++)
    line(
      head,
      whisker,
      [
        V(s * (0.023 + j * 0.002), 0.024, 0.034),
        V(s * (0.031 + j * 0.004), 0.037 - j * 0.0015, 0.047),
        V(s * (0.044 + j * 0.009), 0.067 - j * 0.007, 0.036),
      ],
      0.000088,
    );
  line(
    head,
    lip,
    [
      onPad(0, -0.0295),
      onPad(0.004, -0.0315),
      onPad(0.009, -0.0325),
      onPad(0.013, -0.0318),
      onPad(0.017, -0.0307),
    ],
    0.00042,
  );
}
const nose = fur(
  head,
  [
    [-0.023, 0, 0, 0.073],
    [-0.021, 0.003, 0.0022, 0.073],
    [-0.017, 0.0078, 0.0038, 0.0715],
    [-0.014, 0.0083, 0.0036, 0.07],
    [-0.0126, 0.004, 0.0025, 0.069],
    [-0.012, 0, 0, 0.068],
  ],
  (q) => C(0xf39791).lerp(C(0x9b4545), 0.54 * sm(-0.014, -0.022, q.y)),
  0,
  0,
  'y',
  40,
  18,
);
for (let s of [-1, 1])
  oval(head, 0x6f3530, s * 0.00535, -0.0178, 0.0743, 0.0018, 0.0008, 0.00062, false).rotation.z = s * 0.53;
line(
  head,
  lip,
  [-0.022, -0.025, -0.028, -0.0295].map((y) => V(0, y, muzzleDepth(0, y) + 0.00025)),
  0.00038,
);

// Keep face detail independent of the original coat and room random sequence.
seed = 3163022840;
