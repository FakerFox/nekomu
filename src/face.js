const head = new T.Group(),
  wave = (v) => sm(0.22, 0.87, cos(v));
function facePaint({ x, y, z }, u) {
  let a = abs(x),
    e = hypot((a - 0.026) / 0.017, (y - 0.0045) / 0.013);
  let white = sm(-0.016, -0.029, y + 0.42 * a - 0.014 * sm(0.03, 0.066, z)) * sm(-0.034, 0.022, z);
  white = max(white, sm(0.013, 0.004, a + y * 0.44 + 0.001 * sin(y * 340)) * sm(0.032, 0.046, z));
  let brow = sm(0.01, 0.024, y) * wave(a * 390 + sin(y * 140) * 0.69 + sin(z * 230) * 0.24 + 2.6);
  let cheek = sm(0.029, 0.046, a) * sm(0.024, 0.004, y) * wave(y * 402 + z * 99 + sin(z * 120) * 0.48);
  let eyeliner =
    sm(0.003, 0.007, y) * sm(0.027, 0.038, a) * sm(0.006, 0, abs(y - 0.009 - (a - 0.037) * 0.54));
  let c = ginger(0.84 * brow + 0.85 * cheek + eyeliner, white, sm(0.025, -0.026, y) * 0.65);
  if (z > 0.023) c.lerp(ivory, 0.72 * sm(1.64, 1.07, e)).lerp(C(0xbd7840), 0.22 * sm(1.06, 0.76, e));
  return c;
}
fur(
  head,
  [
    // Close the underside of the jaw. A rolled head exposes this pole.
    [-0.054, 0, 0, 0.022],
    [-0.053, 0.009, 0.013, 0.022],
    [-0.049, 0.033, 0.036, 0.014],
    [-0.037, 0.05, 0.05, 0.008],
    [-0.019, 0.06, 0.056, 0.001],
    [0, 0.061, 0.055, 0],
    [0.021, 0.06, 0.052, -0.003],
    [0.038, 0.05, 0.045, -0.007],
    [0.051, 0.031, 0.031, -0.01],
    [0.056, 0, 0, -0.011],
  ],
  facePaint,
  19900,
  0.0078,
  'face',
  112,
  81,
  (q, u) => {
    let a = abs(q.x);
    q.z +=
      sm(0.018, 0.05, q.z) *
      (0.016 * sm(0.026, 0, a) * sm(0.018, -0.02, q.y) - 0.004 * sm(0.019, 0, hypot(a - 0.026, q.y - 0.005)));
  },
);
const irisMap = texture(512, (g, n) => {
  g.translate(256, 256);
  let gr = g.createRadialGradient(0, 0, 0, 0, 0, 256);
  for (let [s, c] of [
    [0, '#241e16'],
    [0.43, '#a88242'],
    [0.64, '#d4ba69'],
    [0.82, '#97a054'],
    [0.96, '#495232'],
    [1, '#241b17'],
  ])
    gr.addColorStop(s, c);
  g.fillStyle = gr;
  g.fillRect(-256, -256, n, n);
  for (let i = 0; i < 2300; i++) {
    g.rotate(rand() * TAU);
    g.strokeStyle = rand() > 0.5 ? '#472c1460' : '#fff6c85c';
    g.lineWidth = rn(0.3, 2.3);
    g.beginPath();
    g.moveTo(0, rn(90, 219));
    g.lineTo(rn(-5, 5), rn(175, 252));
    g.stroke();
  }
  gr = g.createLinearGradient(0, -256, 0, 234);
  gr.addColorStop(0, '#1f120df5');
  gr.addColorStop(0.64, '#1f120d00');
  g.fillStyle = gr;
  g.fillRect(-256, -256, n, n);
});
const eyes = [],
  pupils = [],
  lids = [],
  ears = [],
  ink = mat(0x301c17),
  white = mat(0xfff8ec),
  shine = new T.MeshBasicMaterial({ color: 0xffffff }),
  whisker = new T.MeshBasicMaterial({ color: 0xfff9e5, transparent: true, opacity: 0.76 });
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
  let eye = group(head, s * 0.026, 0.004, 0.0475);
  eye.rotation.order = 'YXZ';
  eye.rotation.y = s * 0.425;
  eye.rotation.z = s * 0.156;
  eyes.push(eye);
  lids.push(
    line(
      head,
      ink,
      [V(s * 0.012, 0.002, 0.056), V(s * 0.025, 0.003, 0.055), V(s * 0.04, 0.005, 0.045)],
      0.00085,
    ),
  );
  oval(eye, ink, 0, 0, -0.0008, 0.01532, 0.01165, 0.0059);
  let lens = new T.RingGeometry(0.00001, 1, 48, 10),
    lp = lens.attributes.position;
  for (let j = 0; j < lp.count; j++) {
    let x = lp.getX(j),
      y = lp.getY(j);
    lp.setXYZ(j, x, y * (1 - 0.24 * x * x), 0.0035 * (1 - x * x - y * y));
  }
  let iris = mesh(eye, lens, new T.MeshBasicMaterial({ map: irisMap }), 0, -0.00035, 0.0034, false);
  iris.scale.set(0.0139, 0.01015, 1);
  pupils.push(oval(eye, mat(0x0a0c0c, { roughness: 0.18 }), 0, 0.00035, 0.00488, 0.00725, 0.01065, 0.00266, false));
  oval(eye, shine, -0.0044, 0.0049, 0.00742, 0.0023, 0.0018, 0.0005, false);
  oval(eye, shine, -0.0011, 0.0048, 0.00743, 0.00065, 0.00093, 0.0003, false);
  oval(
    eye,
    new T.MeshBasicMaterial({ color: 0xf9efd2 }),
    0.007,
    -0.006,
    0.00618,
    0.00075,
    0.00075,
    0.00035,
    false,
  );
  let cheek = group(head, s * 0.012, -0.024, 0.055);
  fur(
    cheek,
    [
      [-0.014, 0.001, 0.001],
      [-0.011, 0.013, 0.012],
      [-0.004, 0.018, 0.016],
      [0.005, 0.017, 0.015],
      [0.012, 0.008, 0.009],
      [0.013, 0, 0],
    ],
    () => ivory.clone(),
    2400,
    0.003,
    'face',
    32,
    18,
  );
  for (let j = 0; j < 11; j++) {
    let a = rn(0.01, 0.026),
      y = -0.02 - j * 0.0011,
      z = 0.072 - (a - 0.01) * 0.35;
    oval(head, 0x91634c, s * a, y, z, 0.00065, 0.00054, 0.00055, false);
    line(
      head,
      whisker,
      [
        V(s * a, y, z),
        V(s * 0.043, y + 0.005 - j * 0.001, 0.077),
        V(s * 0.079, y + 0.011 - j * 0.0025, 0.07),
        V(s * rn(0.095, 0.128), y + 0.01 - j * 0.0045, rn(0.026, 0.067)),
      ],
      rn(0.000095, 0.000211),
    );
  }
  for (let j = 0; j < 4; j++)
    line(
      head,
      whisker,
      [
        V(s * 0.024, 0.024, 0.037),
        V(s * 0.041, 0.039, 0.048),
        V(s * (0.055 + j * 0.01), 0.069 - j * 0.009, 0.043),
      ],
      0.00012,
    );
  line(
    head,
    ink,
    [
      V(0, -0.032, 0.073),
      V(s * 0.007, -0.035, 0.0718),
      V(s * 0.014, -0.035, 0.069),
      V(s * 0.021, -0.033, 0.0656),
    ],
    0.00049,
  );
}
oval(head, white, 0, -0.039, 0.049, 0.019, 0.012, 0.016);
let pink = mat(0xe88a82, { roughness: 0.5 });
const nose = fur(
  head,
  [
    [-0.022, 0.001, 0.001, 0.074],
    [-0.018, 0.006, 0.003, 0.074],
    [-0.014, 0.009, 0.003, 0.073],
    [-0.012, 0.005, 0.002, 0.072],
    [-0.011, 0, 0, 0.072],
  ],
  () => C(0xe4857b),
  0,
  0,
  'y',
  32,
  12,
);
for (let s of [-1, 1])
  oval(head, 0x622e28, s * 0.0054, -0.0167, 0.076, 0.002, 0.00092, 0.00075, false).rotation.z = s * 0.43;
line(head, ink, [V(0, -0.021, 0.074), V(0, -0.026, 0.073), V(0, -0.033, 0.072)], 0.00065);
