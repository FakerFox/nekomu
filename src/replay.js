// Deterministic playback of the very same stepGroup() used in the room.
// The temporary pair has its own rig and state. The room clock and seed
// are restored immediately after recording, including when changing clips.
let review = null,
  actors = null;
const jumpNames = { up: '飛び乗り', down: '飛び降り', hop: '幅跳び' };
const jumpFloor = floor.clone();
jumpFloor.material = floor.material.clone();
jumpFloor.material.map = planks.clone();
jumpFloor.material.map.repeat.multiplyScalar(4);
jumpFloor.scale.set(4, 4, 1);
jumpFloor.visible = false;
scene.add(jumpFloor);
const jumpBench = group();
jumpBench.visible = false;
box(jumpBench, jade, 0, 0.438, 0, 0.96, 0.094, 0.55, 0.026);
box(jumpBench, wood, 0, 0.367, 0, 0.943, 0.048, 0.54, 0.011);
for (let dx of [-0.411, 0.411])
  for (let dz of [-0.217, 0.217]) {
    box(jumpBench, wood, dx, 0.1725, dz, 0.056, 0.345, 0.052, 0.009);
    ao(jumpBench, dx, dz, 0.18, 0.15);
  }
ao(jumpBench, 0, 0, 1.35, 0.81, 0.38);
function jumpPhase(c) {
  let j = c.flight;
  if (!j?.ready) return j ? '着地点を見る' : '姿勢を戻す';
  let age = t - c.since;
  if (c.mode === 'coil') {
    if (j.down) return age < 0.24 ? '縁をのぞく' : '前足を下ろす';
    return age < j.crouch - j.lead ? '腰を落とす' : age < j.crouch ? '前足を浮かせる' : '後ろ足で蹴る';
  }
  if (c.mode === 'air') return j.progress < 0.59 ? '前足を伸ばす' : '着地に備える';
  return age < (j.down ? 0.119 : 0.103) ? '前足で着地' : age < 0.18 ? '後ろ足が着く' : '姿勢を戻す';
}
function recordPass(kind) {
  const live = cats,
    clock = t,
    random = seed;
  seed = 2739;
  t = 0;
  try {
    if (!actors) actors = [newCat(0), newCat(1)];
    const jump = !!jumpNames[kind],
      hz = jump ? 120 : 60;
    cats = jump ? [actors[0]] : actors;
    actors[1].root.visible = !jump;
    function walker(c, x, z, dir, mode = 'walk') {
      resetSlip(c);
      c.flight = c.place = c.reserved = c.queue = null;
      c.root.visible = true;
      c.model.geometry = modelHigh;
      c.hair.visible = true;
      c.p.set(0.64 + x, 0, 0.45 + z);
      c.dir = c.heading = c.lastDir = c.root.rotation.y = dir;
      c.ground = null;
      c.goal.copy(ahead(c.p, dir, 2.68));
      c.size = c.id ? 0.96 : 1;
      c.root.scale.setScalar(c.size);
      c.nature = 0.46 / 0.466;
      c.blink = 2.25 + c.id * 1.6;
      c.offset = c.id * 1.3;
      c.phase = 0;
      for (let name of [
        'actual',
        'speed',
        'angular',
        'curl',
        'sit',
        'tor',
        'turn',
        'motion',
        'look',
        'pitch',
        'trail',
        'avoidTail',
        'tailLift',
        'stretch',
        'bend',
      ])
        c[name] = 0;
      act(c, mode, 12);
      pose(c, 1);
    }
    if (jump) {
      let c = cats[0];
      walker(c, -0.64, -0.45, PI / 2, 'wait');
      if (kind === 'down') {
        c.p.y = 0.485;
        c.place = { top: c.p.clone(), base: V(0.941, 0, 0) };
      }
      if (kind === 'up') c.reserved = { base: c.p.clone(), top: V(0.941, 0.485, 0) };
      launch(c, V(0.941, kind === 'up' ? 0.485 : 0, 0), kind);
    } else {
      walker(cats[0], -1.105, 0, PI / 2);
      if (kind === 'cross') walker(cats[1], 0, -1.105, 0);
      else if (kind === 'slant') walker(cats[1], 0.704, -0.852, -0.691);
      else if (kind === 'park') walker(cats[1], 0, 0.06, 1.49, 'wait');
      else walker(cats[1], 1.105, kind === 'offset' ? 0.081 : 0, -PI / 2);
    }
    const frames = [];
    for (let i = 0; i <= (jump ? 160 : 259); i++) {
      t += 1 / hz;
      stepGroup(1 / hz);
      for (let c of cats) pose(c, 1 / hz);
      if (!jump && i < 48) continue;
      frames.push(
        cats.map((c) => {
          let bones = new Float32Array(16 * c.m.length);
          c.m.forEach((m, j) => m.toArray(bones, 16 * j));
          let j = c.flight;
          let shadowY = j?.ready ? ((c.mode === 'land' ? j.to.y : j.from.y) - c.p.y) / c.size : 0;
          return {
            p: c.p.clone(),
            yaw: c.dir,
            bones,
            phase: jump ? jumpPhase(c) : '',
            shadowY,
            air: c.mode === 'air',
            pads: c.paws.map((o) => [o.position.x, o.position.z, o.material.opacity]),
          };
        }),
      );
    }
    return frames;
  } finally {
    cats = live;
    t = clock;
    seed = random;
  }
}
function beginReview(kind) {
  if (!review) {
    let saved = [...cats.map((c) => c.root), ball, mouseToy, ballAO, visitor, mark, food, markers].map(
      (o) => [o, o.visible],
    );
    for (let [o] of saved) o.visible = false;
    review = {
      saved,
      bg: scene.background,
      room: room.visible,
      floor: floor.visible,
      speed: 0.5,
      angle: 0,
      elevation: PI / 2,
      zoom: 1,
    };
    $('demoRate').textContent = '0.5×';
    keys.clear();
    touches.clear();
    drag = null;
    document.body.classList.add('review');
  }
  let r = review,
    jump = !!jumpNames[kind];
  if (jump !== r.jump) {
    r.angle = 0;
    r.elevation = jump ? 0.079 : PI / 2;
    r.zoom = 1;
    r.speed = jump ? 0.25 : 0.5;
    $('demoRate').textContent = r.speed + '×';
  }
  r.jump = jump;
  r.hz = jump ? 120 : 60;
  floor.visible = jump ? false : r.floor;
  jumpFloor.visible = jump;
  room.visible = jump ? false : r.room;
  scene.background = jump ? C(0xf7f1e6) : r.bg;
  jumpBench.visible = kind === 'up' || kind === 'down';
  jumpBench.position.x = kind === 'up' ? 1.125 : -0.226;
  $('passModes').hidden = jump;
  $('passTab').setAttribute('aria-pressed', !jump);
  $('overhead').textContent = jump ? '真横に戻す' : '真上に戻す';
  $('legend').innerHTML = jump ? '<i></i>前足　<i></i>後ろ足' : '<i></i>肩　<i></i>腰';
  r.kind = kind;
  r.frames = recordPass(kind);
  r.at = 0;
  r.running = true;
  for (let b of document.querySelectorAll('[data-pass]'))
    b.setAttribute('aria-pressed', b.dataset.pass === kind);
  $('scrub').max = r.frames.length - 1;
  reviewPlay(true);
  showReview(0);
}
function endReview() {
  if (!review) return;
  for (let c of actors) c.root.visible = false;
  for (let [o, v] of review.saved) o.visible = v;
  jumpFloor.visible = false;
  floor.visible = review.floor;
  jumpBench.visible = false;
  room.visible = review.room;
  scene.background = review.bg;
  review = null;
  document.body.classList.remove('review');
  resetView = true;
  still = 0;
  keys.clear();
  touches.clear();
  drag = null;
  view(1);
  status();
  $('demo').focus({ preventScroll: true });
}
function reviewPlay(running) {
  review.running = running;
  $('demoPlay').textContent = running ? '一時停止' : '再生';
}
function seekReview(frame) {
  reviewPlay(false);
  review.at = cl(frame, 0, review.frames.length - 1);
}
function showReview(dt) {
  let r = review,
    N = r.frames.length;
  if (r.running) {
    r.at += dt * r.hz * r.speed;
    if (r.at >= N + 7) r.at = 0;
  }
  let idx = min(N - 1, Math.floor(r.at)),
    pair = r.frames[idx];
  let a = r.angle,
    e = r.elevation,
    center,
    dist;
  if (r.jump) {
    let horizontal = r.kind === 'hop';
    center = V(0.409, horizontal ? 0.295 : 0.416, 0);
    dist =
      max((horizontal ? 1.62 : 2.26) * max(1, min(1.43, 580 / innerHeight)), 3.12 / camera.aspect) * r.zoom;
  } else {
    center = V().lerpVectors(pair[0].p, pair[1].p, 0.5);
    center.y = 0.158;
    let x = pair[0].p.x - pair[1].p.x,
      z = pair[0].p.z - pair[1].p.z;
    let span = Math.abs(x * cos(a) - z * sin(a)),
      depth = Math.abs(x * sin(a) + z * cos(a));
    dist = max(1.38 + 0.34 * depth, ((span + 0.954) * 1.56) / camera.aspect, (depth + 0.58) * 2.16) * r.zoom;
  }
  camera.up.set(-sin(a) * sin(e), cos(e), -cos(a) * sin(e));
  camera.position
    .set(sin(a) * cos(e), sin(e), cos(a) * cos(e))
    .multiplyScalar(dist)
    .add(center);
  camera.lookAt(center);
  camera.updateMatrixWorld();
  camera.up.set(0, 1, 0);
  for (let k = 0; k < pair.length; k++) {
    let c = actors[k],
      p = pair[k];
    c.p.copy(p.p);
    c.root.rotation.y = p.yaw;
    c.shadow.visible = !p.air;
    c.shadow.position.y = 0.004 + p.shadowY;
    for (let pad of c.paws) {
      pad.visible = !p.air;
      pad.position.y = 0.004 + p.shadowY;
    }
    for (let j = 0; j < c.m.length; j++) c.m[j].fromArray(p.bones, j * 16);
    for (let j = 0; j < 4; j++) {
      let pad = c.paws[j],
        v = p.pads[j];
      pad.position.x = v[0];
      pad.position.z = v[1];
      pad.material.opacity = v[2];
    }
  }
  $('scrub').value = idx;
  $('demoTime').textContent = (idx / r.hz).toFixed(2) + ' 秒';
  $('demoPhase').textContent = r.jump ? pair[0].phase : 'すれ違い';
  renderer.render(scene, camera);
  let overlay = $('track'),
    dots = $('dots').checked;
  overlay.hidden = !dots;
  if (!dots) return;
  if (overlay.width !== innerWidth * 2 || overlay.height !== innerHeight * 2) {
    overlay.width = innerWidth * 2;
    overlay.height = innerHeight * 2;
  }
  let ctx = overlay.getContext('2d');
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  for (let k = 0; k < pair.length; k++) {
    let c = actors[k];
    for (let bone of r.jump ? [17, 9] : [0, 2]) {
      let col = bone === 2 || bone === 9 ? '#177467' : '#b44323',
        u,
        v;
      let pos = V(),
        m = new T.Matrix4();
      ctx.beginPath();
      for (let j = max(0, idx - 26); j <= idx; j++) {
        let snap = r.frames[j][k];
        m.fromArray(snap.bones, 16 * bone);
        if (r.jump) pos.set(bone === 9 ? -0.044 : -0.047, 0.019, bone === 9 ? 0.127 : -0.118);
        else pos.set(0, bone === 2 ? 0.214 : 0.221, bone === 2 ? 0.115 : -0.129);
        pos.applyMatrix4(m).multiplyScalar(c.size);
        let px = pos.x,
          pz = pos.z;
        pos.x = px * cos(snap.yaw) + pz * sin(snap.yaw);
        pos.z = pz * cos(snap.yaw) - px * sin(snap.yaw);
        pos.add(snap.p).project(camera);
        u = (pos.x + 1) * innerWidth * 0.5;
        v = (1 - pos.y) * innerHeight * 0.5;
        ctx.lineTo(u, v);
      }
      ctx.strokeStyle = '#fff8';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(u, v, 5.4, 0, TAU);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}
$('demo').onclick = () => beginReview('up');
$('passTab').onclick = () => beginReview('head');
$('leaveReview').onclick = endReview;
for (let b of document.querySelectorAll('[data-pass]')) b.onclick = () => beginReview(b.dataset.pass);
$('scrub').oninput = (e) => seekReview(+e.target.value);
$('demoPlay').onclick = () => {
  if (!review.running && review.at >= review.frames.length - 1) review.at = 0;
  reviewPlay(!review.running);
};
$('demoRate').onclick = () => {
  review.speed = review.speed === 0.5 ? 0.25 : review.speed === 0.25 ? 1 : 0.5;
  $('demoRate').textContent = review.speed + '×';
};
$('overhead').onclick = () => {
  review.angle = 0;
  review.elevation = review.jump ? 0.079 : PI / 2;
  review.zoom = 1;
};
