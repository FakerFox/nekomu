const aoMap = texture(128, (g, n) => {
  let grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let [r, a] of [
    [0, 0.98],
    [0.33, 0.64],
    [0.65, 0.17],
    [1, 0],
  ])
    grad.addColorStop(r, 'rgba(42,20,8,' + a + ')');
  g.fillStyle = grad;
  g.fillRect(0, 0, n, n);
});
function ao(p, x, z, w, d, a = 0.5, y = 0.002) {
  let o = mesh(
    p,
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({ map: aoMap, transparent: true, opacity: a, depthWrite: false }),
    x,
    y,
    z,
    false,
  );
  o.rotation.x = -PI / 2;
  return o;
}
const hemi = new T.HemisphereLight(0xeef3ff, 0xffc191, 1.29);
scene.add(hemi);
let sun = new T.DirectionalLight(0xffedd1, 2.11);
sun.position.set(-3.6, 3.75, -5.7);
scene.add(sun);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -3.7, right: 3.7, top: 3.7, bottom: -3.7, near: 0.4, far: 16 });
sun.shadow.normalBias = 0.0025;
sun.shadow.bias = -0.00016;
let key = new T.DirectionalLight(0xfffbf6, 1.26);
key.position.set(-4, 4, 2);
scene.add(key);
let rim = new T.DirectionalLight(0xfff0d9, 1.01);
rim.position.set(1, 1, -3);
scene.add(rim);
const oakTex = texture(1536, (g, n) => {
  let h = n / 12;
  for (let i = 0; i < 12; i++) {
    let y = i * h;
    g.fillStyle = 'hsl(' + rn(28, 34) + ' 45% ' + rn(60, 70) + '%)';
    g.fillRect(0, y, n, h);
    let knot = rn(0, n),
      mid = rn(18, h - 18);
    for (let j = 0; j < 570; j++) {
      let a = rand() * h;
      g.strokeStyle =
        rand() < 0.53 ? 'rgba(82,35,9,' + rn(0.015, 0.13) + ')' : 'rgba(255,241,189,' + rn(0.03, 0.18) + ')';
      g.lineWidth = rn(0.25, 1.6);
      g.beginPath();
      let start = rn(-480, n),
        end = start + rn(70, 1040),
        w = rn(0, 2);
      for (let x = start; x < end; x += 8) {
        let l = a - mid;
        g.lineTo(
          x,
          y +
            a +
            sin(x * 0.019 + a * 0.07) * 1.6 +
            sin(x * 0.006 + a * 0.18) * 2.1 +
            sin(x * 0.073 + a) * w * 0.37 +
            ((16 * l) / (abs(l) + 4)) * Math.exp(-((x - knot) ** 2 / 13200 + (l * l) / 600)),
        );
      }
      g.stroke();
    }
    g.fillStyle = '#59371788';
    g.fillRect(0, y, n, 1.65);
    g.fillRect(rn(0, n), y, 1.3, h);
    g.fillStyle = '#fffad360';
    g.fillRect(0, y + 2, n, 1.5);
  }
  let frame = g.getImageData(0, 0, n, n);
  for (let i = 0; i < frame.data.length; i += 4) {
    let a = rn(-6, 6);
    for (let j = 0; j < 3; j++) frame.data[i + j] += a;
  }
  g.putImageData(frame, 0, 0);
});
let wood = mat(0xca9465, { map: oakTex }),
  walnut = mat(0x906043, { map: oakTex });
let planks = oakTex.clone();
planks.repeat.set(3.5, 3);
const floor = mesh(
  scene,
  new T.PlaneGeometry(6.6, 5.6),
  mat(0xf3e3d2, { map: planks, roughness: 0.62, bumpMap: planks, bumpScale: 0.004 }),
  0,
  0,
  0,
  false,
);
floor.rotation.x = -PI / 2;
let linen = texture(256, (g, n) => {
  g.fillStyle = '#ebdfcf';
  g.fillRect(0, 0, n, n);
  for (let x = 0; x < n; x += 2)
    for (let y = 0; y < n; y += 2) {
      g.fillStyle = rand() > 0.5 ? '#00000022' : '#ffffffaa';
      g.fillRect(x, y, 1.4, 2.7);
    }
});
linen.repeat.set(6, 4);
function cloth(c) {
  return mat(c, { map: linen, bumpMap: linen, bumpScale: 0.003 });
}
const plaster = mat(0xeee2cd),
  trim = mat(0xfff5e5);
let room = group();
let walls = [];
function wall(x, y, z, w, h, d) {
  let o = box(room, plaster, x, y, z, w, h, d);
  walls.push(o);
  return o;
}
wall(-2.94, 1.5, -2.84, 0.72, 3, 0.08);
wall(1.94, 1.5, -2.84, 2.72, 3, 0.08);
wall(-1, 2.73, -2.84, 3.16, 0.54, 0.08);
wall(-1, 0.067, -2.84, 3.16, 0.134, 0.08);
for (let s of [-1, 1]) {
  wall(s * 3.34, 1.5, 0, 0.08, 3, 5.6);
  box(room, trim, s * 3.282, 0.063, 0, 0.038, 0.126, 5.6, 0.003);
  box(room, trim, 0, 0.063, s * 2.78, 6.6, 0.126, 0.04, 0.003);
}
wall(0, 1.5, 2.84, 6.6, 3, 0.08);
for (let x of [-2.58, -1.53, -0.47, 0.58]) box(room, trim, x, 1.28, -2.8, 0.055, 2.36, 0.135, 0.007);
for (let y of [0.14, 1.16, 2.46]) box(room, trim, -1, y, -2.796, 3.24, 0.06, 0.15, 0.007);
box(room, wood, -1, 0.132, -2.73, 3.37, 0.038, 0.28, 0.007);
const outdoor = texture(1024, (g, n) => {
  let grad = g.createLinearGradient(0, 0, 0, n);
  grad.addColorStop(0, '#cfecf8');
  grad.addColorStop(0.52, '#fff8cf');
  grad.addColorStop(1, '#779349');
  g.fillStyle = grad;
  g.fillRect(0, 0, n, n);
  for (let i = 0; i < 230; i++) {
    let x = rand() * n,
      y = rn(200, n),
      h = rn(56, 96),
      l = rn(87, 103) - y * 0.038;
    for (let j = 0; j < 96; j++) {
      g.beginPath();
      g.fillStyle = 'hsla(' + h + ',' + rn(25, 88) + '%,' + (l + rn(-9, 22)) + '%,.77)';
      g.arc(x + rn(-95, 95), y + rn(-94, 94), rn(3, 26), 0, TAU);
      g.fill();
    }
  }
  g.filter = 'blur(5px)';
  g.drawImage(g.canvas, 0, 0);
});
mesh(room, new T.PlaneGeometry(8, 4.3), new T.MeshBasicMaterial({ map: outdoor }), -1, 1.36, -3.35, false);
for (let x of [-2.62, 0.62]) {
  let g = new T.PlaneGeometry(0.74, 2.58, 90, 14),
    pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let u = pos.getX(i),
      v = pos.getY(i);
    pos.setXYZ(
      i,
      u * (1 - v * 0.11) + 0.04 * sin(v * 3),
      v + 0.012 * cos(u * 49),
      0.061 * sin(u * 49 + v * 0.44) + 0.021 * sin(u * 98 + v * 0.78),
    );
  }
  g.computeVertexNormals();
  mesh(
    room,
    g,
    mat(0xfff7e8, { side: T.DoubleSide, transparent: true, opacity: 0.84 }),
    x,
    1.34,
    -2.52,
    false,
  );
}
const rugTex = texture(1024, (g, n) => {
  g.fillStyle = '#eee0c6';
  g.fillRect(0, 0, n, n);
  g.translate(512, 512);
  let teal = '#748e85',
    rust = '#b76746',
    cream = '#fff0d8';
  for (let [r, w, c] of [
    [501, 18, teal],
    [484, 5, teal],
    [430, 4, rust],
    [418, 5, teal],
    [382, 3, teal],
    [49, 4, teal],
  ]) {
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.lineWidth = w;
    g.strokeStyle = c;
    g.stroke();
  }
  for (let i = 0; i < 72; i++) {
    g.rotate(TAU / 72);
    g.fillStyle = i % 2 ? teal : rust;
    g.beginPath();
    g.moveTo(0, 435);
    g.lineTo(15, 456);
    g.lineTo(0, 476);
    g.lineTo(-15, 456);
    g.fill();
    g.fillStyle = cream;
    g.fillRect(-3, 452, 6, 8);
    g.fillStyle = teal;
    g.fillRect(-2, 393, 4, 13);
  }
  for (let i = 0; i < 420000; i++) {
    g.fillStyle = rand() > 0.5 ? '#3c26141f' : '#ffffff65';
    g.fillRect(rn(-512, 512), rn(-512, 512), rn(0.5, 3.7), 1.1);
  }
});
let rug = mesh(
  room,
  new T.CircleGeometry(1.17, 120),
  mat(0xffffff, { map: rugTex, bumpMap: rugTex, bumpScale: 0.004 }),
  -0.85,
  0.001,
  -0.84,
  false,
);
rug.rotation.x = -PI / 2;
const jade = cloth(0x66857b),
  sand = cloth(0xffebc2),
  sienna = cloth(0xde7754);
function sofa() {
  let g = group(room, 1.78, 0, -2.022);
  ao(g, 0, 0, 3.65, 1.68, 0.7);
  for (let s of [-1, 1])
    for (let k of [-1, 1]) {
      cyl(g, walnut, s * 0.897, 0.109, k * 0.331, 0.044, 0.029, 0.218);
      ao(g, s * 0.897, k * 0.331, 0.24, 0.24);
    }
  box(g, walnut, 0, 0.199, 0, 2.15, 0.083, 0.873, 0.027);
  box(g, jade, 0, 0.287, 0, 2.14, 0.137, 0.9, 0.045);
  for (let s of [-1, 1]) {
    box(g, jade, s * 0.464, 0.4, 0.064, 0.915, 0.17, 0.728, 0.065);
    box(g, jade, s * 0.467, 0.627, -0.298, 0.937, 0.695, 0.25, 0.081).rotation.x = -0.137;
    box(g, jade, s * 0.996, 0.464, 0, 0.17, 0.443, 0.918, 0.066);
    let pillow = box(g, s > 0 ? sienna : sand, s * 0.675, 0.656, -0.016, 0.427, 0.438, 0.189, 0.085);
    pillow.rotation.set(-0.34, s * -0.4, s * -0.24);
  }
}
sofa();
function plant(x, z, h, y = 0, base = 0xe4b698) {
  let g = group(room, x, y, z);
  g.scale.setScalar(h);
  ao(g, 0, 0, 0.85, 0.77, 0.46);
  cyl(g, base, 0, 0.14, 0, 0.153, 0.117, 0.28);
  cyl(g, base, 0, 0.267, 0, 0.162, 0.16, 0.042);
  cyl(g, 0x453022, 0, 0.289, 0, 0.147, 0.147, 0.008);
  let stem = mat(0x506038);
  for (let i = 0; i < 18; i++) {
    let angle = i * 2.4,
      l = rn(0.124, 0.35),
      height = rn(0.48, 0.96) - l * 0.53;
    let a = V(sin(angle) * l, height, cos(angle) * l),
      b = V(0, 0.286, 0);
    line(g, stem, [b, V(a.x * 0.3, height * 0.92, a.z * 0.3), a], 0.004, 6);
    let leaf = oval(
      g,
      mat([0x5c803c, 0x91a85b, 0x437249, 0x3c652e][i % 4]),
      a.x,
      a.y,
      a.z,
      0.076,
      0.013,
      0.155,
    );
    leaf.rotation.set(rn(-0.56, 0.57), angle, rn(-0.64, 0.64), 'YXZ');
  }
}
plant(-1.94, -2.18, 1.22);
plant(2.78, 1.87, 1.46, 0, 0xb56545);
const shelfDepth = 0.62;
function shelf(x, z, theta) {
  let g = group(room, x, 0, z);
  g.rotation.y = theta;
  ao(g, 0, 0, 2.78, 1.14, 0.59);
  const topY = 0.866,
    thickness = 0.045;
  for (let y of [0.13, 0.494, topY]) box(g, wood, 0, y, 0, 1.89, thickness, shelfDepth, 0.008);
  for (let x of [-0.912, -0.22, 0.37, 0.912])
    box(g, wood, x, 0.468, 0, 0.041, 0.815, shelfDepth - 0.007, 0.005);
  let bookColors = [0x993b2c, 0x747862, 0x365763, 0xf5e9cb, 0xd4994b, 0x48534b];
  for (let y of [0.153, 0.516])
    for (let x of [-0.86, -0.169, 0.419]) {
      let n = rn(3, 7);
      for (let i = 0; i < n; i++) {
        let h = rn(0.185, 0.317),
          c = bookColors[Math.floor(rand() * 6)];
        box(g, c, x + i * 0.065 + 0.03, y + h / 2, 0.148, 0.059, h, 0.247, 0.003);
        box(g, 0xdcc397, x + i * 0.065 + 0.03, y + h * 0.79, 0.273, 0.052, 0.009, 0.003);
      }
    }
  // Keep the approach normal to the edge. The middle of the board is
  // reserved for a single landing and the turn before the descent.
  return {
    shelf: g,
    top: V(x, topY + thickness / 2, z),
    base: V(x + sin(theta) * 1.22, 0, z + cos(theta) * 1.22),
  };
}
const shelfSpots = [shelf(-2.975, -0.25, PI / 2), shelf(0.4, 2.475, PI)];
function print(x, z, y, w, a) {
  let g = group(room, x, y, z);
  g.rotation.y = a;
  box(g, walnut, 0, 0, 0, w, w * 1.23, 0.038, 0.007);
  box(g, trim, 0, 0, 0.021, w * 0.931, w * 1.164, 0.009);
  let t = texture(512, (ctx, n) => {
    ctx.fillStyle = '#ebd9b7';
    ctx.fillRect(0, 0, n, n);
    ctx.fillStyle = '#d46237';
    ctx.beginPath();
    ctx.arc(330, 175, 98, 0, TAU);
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = ['#d4a06a', '#789084', '#255253'][i];
      ctx.beginPath();
      ctx.moveTo(0, n);
      for (let x = 0; x <= n; x++) ctx.lineTo(x, 289 + 71 * i + 65 * sin(x * 0.009 + i * 2.2));
      ctx.lineTo(n, n);
      ctx.fill();
    }
  });
  mesh(g, new T.PlaneGeometry(w * 0.796, w * 0.976), mat(0xffffff, { map: t }), 0, 0, 0.027);
}
print(1.96, -2.767, 1.64, 0.81, 0);
print(3.272, 0.15, 1.24, 1.21, -PI / 2);
print(-1.98, 2.769, 1.27, 0.94, PI);
let bed = group(room, -2.28, 0, 1.62);
// The low cushion and the raised seam share their profile with bedHeight().
bed.scale.y = 0.5;
ao(bed, 0, 0, 1.24, 0.95, 0.54);
oval(bed, sand, 0, 0.075, 0, 0.421, 0.071, 0.354);
let border = mesh(bed, new T.TorusGeometry(0.349, 0.084, 24, 80), sienna, 0, 0.124, 0);
border.rotation.x = PI / 2;
border.scale.y = 0.84;

const ball = group(),
  food = group();
let wool = cloth(0xcb482c);
oval(ball, wool, 0, 0, 0, 0.039, 0.039, 0.039);
for (let i = 0; i < 26; i++) {
  let r = mesh(
    ball,
    new T.TorusGeometry(0.0385, 0.00146, 5, 40),
    i % 4 ? 0xe96643 : 0xffad76,
    0,
    0,
    0,
    false,
  );
  r.rotation.set(i * 1.781, i * 0.9, i);
}
ball.position.set(-0.38, 0.04, 0.21);
let ballAO = ao(scene, 0, 0, 0.158, 0.158, 0.59, 0.0021);
cyl(food, 0x518f8b, 0, 0.018, 0, 0.081, 0.066, 0.036);
cyl(food, trim, 0, 0.037, 0, 0.082, 0.082, 0.009);
cyl(food, 0x945331, 0, 0.042, 0, 0.064, 0.064, 0.004);
let bits = group(food, 0, 0.041, 0);
for (let i = 0; i < 43; i++) {
  let a = i * 2.4,
    r = 0.058 * sqrt(rand());
  oval(
    bits,
    [0x814221, 0xc57735, 0x9f562e][i % 3],
    sin(a) * r,
    0.017 - r * 0.18,
    cos(a) * r,
    0.009,
    0.007,
    0.008,
  );
}
ao(food, 0, 0, 0.243, 0.243, 0.56);
food.visible = false;
let mark = mesh(
  scene,
  new T.RingGeometry(0.059, 0.065, 48),
  new T.MeshBasicMaterial({ color: 0xfff6d2, transparent: true }),
  0,
  0.004,
  0,
  false,
);
mark.rotation.x = -PI / 2;
mark.visible = false;
