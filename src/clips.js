// Short, repeatable situations for the motion viewer. Use the room's own
// actions and contacts. The duration only limits how many frames we keep.
const motionClips = {
  tower:   { seconds: 6.4, angle: -1.29, distance: 2.25 },
  steps:   { seconds: 5.35, angle: 1.26, distance: 2.22 },
  bed:     { seconds: 4.15, angle: 0.29, elevation: 0.42, distance: 1.82 },
  sit:     { seconds: 2.8, angle: -0.94 },
  loaf:    { seconds: 4, angle: 0.93 },
  sideSit: { seconds: 4, angle: 0.71, elevation: 0.54 },
  listen:  { seconds: 7.4, angle: 1.13, elevation: 0.59 },
  roll:    { seconds: 10.5, angle: 1.18, elevation: 0.94, distance: 1.38 },
  nap:     { seconds: 6.5, angle: 0.59, elevation: 1.1, distance: 1.54 },
  stretch: { seconds: 4.8, angle: 1.16, distance: 1.36 },
  tail:    { seconds: 4.8, angle: 2.17, distance: 1.52 },
  stare:   { seconds: 3.3, angle: -0.31 },
  flehmen: { seconds: 4.2, angle: 0.48, elevation: 0.17, distance: 1.19 },
  eat:     { seconds: 3.7, angle: 0.88 },
  drink:   { seconds: 4.2, angle: 1.23, elevation: 0.14 },
  box:     { seconds: 3.95 + BOX_OUT, angle: -0.47, elevation: 0.48, distance: 1.63 },
  claw:    { seconds: 4.9, angle: -0.18, distance: 1.44 },
  litter:  { seconds: LITTER_TOTAL, angle: 2.1, elevation: 0.45, distance: 1.66 },
  rub:     { seconds: 6, angle: 0.09, elevation: 1.03, distance: 1.83 },
  rain:    { seconds: 5.55, angle: 1.83, elevation: 0.16, distance: 1.49 },
  bird:    { seconds: 7, angle: 1.12, elevation: 0.23, distance: 3.31 },
  thunder: { seconds: 3.5, angle: 0.92, elevation: 0.34 },
  ball:    { seconds: 2.55, angle: -0.17, distance: 1.8 },
  mouse:   { seconds: 2.8, angle: -0.24, elevation: 0.59, distance: 2.09 },
  punch:   { seconds: 6.4, angle: 0.25 },
  knock:   { seconds: 2.18, elevation: 0.45, distance: 1.51 },
  bump:    { seconds: 2.18, elevation: 0.45, distance: 1.51 },
  shoji:   { hz: 120, angle: 0.74, elevation: 0.19 },
  flick:   { seconds: 6, angle: -0.62, distance: 1.48 },
  wand:    { seconds: 6.55, angle: -0.72, distance: 1.46 },
  pet:     { seconds: 7.15, angle: 0.58, distance: 1.31 },
  carry:   { seconds: 4.4, angle: 0.65, distance: 1.39 },
  hug:     { seconds: 5, angle: 0.77, elevation: 0.64 },
  groom:      { seconds: 4.4, pair: true, elevation: 0.42 },
  snuggle:    { seconds: 4, pair: true, elevation: 1.32, distance: 1.43 },
  sitSnuggle: { seconds: 5.2, pair: true, elevation: 0.28, angle: 0.26, distance: 1.32 },
  tease:   { seconds: 2.7, pair: true, elevation: 0.88, distance: 1.66 },
  burst:   { seconds: 4.55, pair: true, tactic: 'burst', elevation: 0.68, distance: 1.65 },
  tiptoe:  { seconds: 3.2, pair: true, tactic: 'tiptoe', elevation: 0.64, distance: 1.68 },
  spat:    { seconds: 18, pair: true, elevation: 0.72, distance: 1.8 },
  pursue:  { seconds: 3, pair: true, elevation: 0.62, distance: 1.96 },
  tug:     { seconds: tugDuration + tugRecovery, pair: true, elevation: 0.49, distance: 1.72 },
  spar:    { seconds: sparDuration, pair: true, elevation: 0.48, angle: -0.24, distance: 1.4, hz: 120 },
  wrestle: { seconds: sparDuration + wrestleDuration, pair: true, elevation: 0.83, distance: 1.52, trim: 1.75, hz: 120 },
};
let clipWindow, clipSparrow, clipDrop;
function windowForClips() {
  if (clipWindow) return;
  clipWindow = group();
  clipSparrow = makeSparrow(clipWindow);
  const glass = mat(0x9cc7c6, { transparent: true, opacity: 0.21, depthWrite: false });
  box(clipWindow, glass, -1, 0.7 + pane.bottom, pane.z, 3, 1.4, 0.004, 0, false);
  box(clipWindow, trim, -1, pane.bottom - 0.03, pane.z, 3.16, 0.06, 0.09, 0.004);
  clipDrop = oval(clipWindow, 0x7db0cd, 0, 0, 0, 0.012, 0.025, 0.009, false);
}

// The same rigid objects that the paws aim at must follow the scrubber.
// Restore their original transforms on switching clips, even when paused.
function propFrame(objects) {
  return objects.map((o) => [o.position.clone(), o.quaternion.clone(), o.scale.clone(), o.material?.opacity, o.visible]);
}
function applyProps(objects, frame) {
  objects.forEach((o, i) => {
    const [p, q, scale, opacity, visible] = frame[i];
    o.visible = visible;
    o.position.copy(p);
    o.quaternion.copy(q);
    o.scale.copy(scale);
    if (opacity != null) o.material.opacity = opacity;
  });
}

function shojiClip(action) {
  const views = {
    climb: { seconds: 3.04, distance: 1.86, focus: V(-0.15, 0.39, 0.11) },
    jump:  { seconds: 2.68, distance: 2.68, focus: V(-0.15, 0.61, 0.11) },
    face:  { distance: 1.48, focus: V(-0.15, 0.295, 0.11), angle: 0.44, elevation: 0.24 },
    punch: { distance: 2.08, focus: V(-0.15, 0.28, 0.19), angle: 0.99, elevation: 0.31 },
  };
  return { ...motionClips.shoji, ...views[action], action };
}

// The household may have no shoji, or a partially mended one. Build the
// same joinery on a separate stage, sharing neither the sheets nor masks.
let clipHall;
function stageShoji(stage, clip, cat, place) {
  if (!clipHall) {
    const root = group(), panels = [];
    const doors = hallShoji(root, roomSizes.wide, panels);
    doors.rotation.y = PI / 2;
    doors.position.set(-0.37, 0, panels[1].sheet.parent.position.x);
    const mats = floor.clone(false);
    mats.material = floor.material.clone();
    fitFloor(mats, roomSizes.standard, 'tatami');
    mats.position.x = roomSizes.standard.width / 2 - 0.37;
    mats.visible = true;
    root.add(mats);
    clipHall = { root, panel: panels[1] };
  }
  const { root, panel } = clipHall;
  jumpFloor.visible = false;
  root.visible = true;
  stage.roots = [root];
  stage.shojiPanel = panel;
  const cell = shojiCell(panel, clip.action === 'punch' ? 0 : 1, 0);
  place(cat, cell.x + 0.32 * min(1, cat.size), cell.z, -PI / 2);
  seekShoji(cat, clip.action);
  const { stand, pass } = cat.clawSite;
  if (pass) {
    cat.p.copy(stand);
    cat.dir = cat.lastDir = cat.root.rotation.y = pass.direction > 0 ? 0 : PI;
  }
  faceClaws(cat);
  if (pass || clip.action === 'face') clip.seconds = cat.timer + 0.65;
  // Only record the tear times. Restore the paper and the scattered
  // pieces analytically, including when seeking back before first contact.
  stage.show = frame => {
    let redraw = false;
    for (const hole of panel.holes) {
      const age = (frame + 1 - Math.round(hole.at * clip.hz)) / clip.hz;
      if (showShojiTear(panel, hole, age)) redraw = true;
    }
    if (redraw) drawShoji(panel);
  };
  stage.dispose = () => clearShojiTears(panel);
}

function fightClip(prank) {
  if (prank === 'spar') return motionClips.spar;
  const clip = { prank, pair: true, hz: 120, elevation: 0.32 };
  if (prank.startsWith('snatch')) {
    const snatch = prank === 'snatch' ? 'rear' : ['snatchFront', 'snatchCounter'].includes(prank) ? 'front' : 'side';
    const outcome = prank === 'snatchDodge' ? 'dodge' : prank === 'snatchCounter' ? 'counter' : 'take';
    return { ...clip, snatch, outcome, seconds: 3.22, distance: 2.06, angle: snatch === 'front' ? 0.57 : 1.07, elevation: 0.53 };
  }
  const sofa = prank === 'sofa', spring = prank === 'spring', above = prank === 'swoop';
  const spot = sofa ? spots[0] : spring ? platforms[1] : lookout;
  const focus = spot.top.clone().lerp(spot.base, 0.5);
  focus.y += 0.155;
  if (sofa) focus.lerp(spots[1].top.clone().lerp(spots[1].base, 0.5), 0.5);
  return { ...clip, spot, focus, seconds: above ? 5.8 : spring ? 2.75 : sofa ? 5.6 : 6.9,
    distance: sofa ? 3.02 : spring ? 2.91 : 3.84,
    angle: yaw(spot.top, spot.base) + (sofa ? 0.35 : above ? 0.9 : -0.8) };
}

// Borrow just the transforms used by each demonstration. Local clocks,
// owners and velocities are restored as soon as the recording is complete.
function stageClip(stage, kind, clip, a, b, place) {
  function use(roots, parts = []) {
    stage.roots = roots;
    stage.objects = roots.concat(parts);
    stage.original = propFrame(stage.objects);
    for (const o of roots) o.visible = true;
  }
  const side = PI / 2;
  const duration = clip.seconds;
  function furniture(o) {
    const copy = o.clone();
    scene.add(copy);
    use([copy]);
    stage.remove = copy;
    return copy;
  }
  place(a, 0, 0, 0);
  if (clip.snatch) kind = 'snatch';
  else if (clip.prank) {
    const { spot, prank } = clip, above = prank === 'swoop', sofa = prank === 'sofa';
    furniture(sofa ? sofaGroup : tower);
    const high = above ? a : b, low = above ? b : a;
    const angle = yaw(spot.top, spot.base);
    place(high, spot.top.x, spot.top.z, sofa ? yaw(spot.top, spots[1].top) : angle);
    high.place = spot;
    high.p.copy(spot.top);
    if (prank === 'fall') highNap(high);
    else act(high, 'perch', 12);
    pose(high, 1);
    const start = above ? ahead(spot.base, angle, 0.17) : sofa ? spots[1].base :
      prank === 'spring' ? spot.base : platforms[0].base;
    place(low, start.x, start.z, above ? angle + side : angle + PI, above ? 'walk' : 'wait');
    beginAmbush(a, b, above, motionRandom(a), {
      response: above ? 'fight' : sofa ? 'bolt' : 'crouch',
      fall: prank === 'fall' ? 'both' : sofa ? 'host' : false,
    });
    a.prank.persistent = false;
    if (prank === 'spring') a.sparPaw = -1;
    return;
  }
  switch (kind) {
    case 'tower': {
      furniture(tower);
      const step = platforms[0];
      place(a, step.base.x, step.base.z, yaw(step.base, step.top));
      a.reserved = step;
      launch(a, step.top, 'up');
      break;
    }
    case 'steps': {
      furniture(wallShelves);
      const top = wallSteps.at(-1).top;
      place(a, top.x, top.z, yaw(top, wallSteps.at(-2).top));
      a.p.y = top.y;
      a.place = wallSteps.at(-1);
      leaveSteps(a, true);
      break;
    }
    case 'bed':
      furniture(bed);
      place(a, bedSpot.base.x, bedSpot.base.z, yaw(bedSpot.base, bedSpot.top));
      a.reserved = bedSpot;
      startBedWalk(a, false);
      break;
    case 'litter':
      furniture(litterBox.g);
      place(a, litterBox.base.x, litterBox.base.z, litterBox.dir);
      arriveLitter(a);
      break;
    case 'rub': {
      const saved = nuisanceSeed;
      stage.restore = () => { nuisanceSeed = saved; };
      nuisanceSeed = 48271;
      place(a, -0.51, -0.54, 0.76);
      go(a, V(), 'call');
      stage.before = () => {
        if (a.mode === 'greet' && !a.rubCooldown) startRub(a, null, 'call');
      };
      break;
    }
    case 'thunder':
      a.flinchAt = 0.49;
      a.thunder = { reaction: 'cower', look: -0.28, side: 1 };
      act(a, 'startle', 0.81);
      stage.before = () => {
        if (a.mode === 'startle' && t >= 0.8) thunderNext(a);
      };
      break;
    case 'bird':
    case 'rain': {
      windowForClips();
      const bird = kind === 'bird';
      const s = clipSparrow;
      use([clipWindow], bird ? [s.bird, s.body, s.skull, ...s.wing, s.feet] : [clipDrop]);
      s.bird.visible = bird;
      clipDrop.visible = !bird;
      place(a, -0.95, bird ? -1.27 : pane.z + 0.354, PI);
      a.windowKind = kind;
      a.windowPaw = -1;
      const target = gazeState(a).starePoint = V();
      act(a, 'windowWatch', 7);
      stage.before = () => {
        if (bird) {
          birdFrame(t, 1, s);
          target.copy(s.bird.position);
        } else {
          dropFrame(a, target, t);
          clipDrop.position.copy(target);
        }
      };
      break;
    }
    case 'nap':
      startFloorNap(a, { seconds: 4.9, manual: true });
      break;
    case 'flehmen':
      act(a, 'sniff', 2);
      stage.before = () => {
        if (a.mode === 'sniff' && t >= 1.26) act(a, 'flehmen', 3);
      };
      break;
    case 'stare':
      gazeState(a).starePoint = V(-0.88, 1.75, 2.1);
      act(a, kind, duration);
      break;
    case 'eat':
      use([food], [bits]);
      food.position.set(0, 0, 0.297);
      bits.scale.setScalar(1);
      act(a, kind, duration);
      break;
    case 'drink':
      use([milk], [milkLiquid, milkRipple]);
      milk.position.set(0, 0, 0.297);
      milkRipple.material.opacity = 0;
      a.drinkTarget = 'milk';
      act(a, kind, duration);
      stage.after = () => {
        const left = 1 - 0.78 * sm(0.58, duration, t);
        milkLiquid.position.y = mix(0.012, 0.023, left);
        milkLiquid.scale.setScalar(0.35 + 0.65 * sqrt(left));
      };
      break;
    case 'box': {
      const g = furniture(dens[1].g);
      g.position.set(0.24, 0, 0);
      g.rotation.y = side;
      place(a, -0.3, 0, side);
      a.den = { center: g.position, dir: side, base: a.p.clone() };
      a.denStart = 0.54;
      act(a, 'boxin', 2.13);
      stage.before = () => {
        if (a.mode === 'boxsleep' && t >= 3.95) exitDen(a);
      };
      break;
    }
    case 'shoji':
      stageShoji(stage, clip, a, place);
      break;
    case 'claw': {
      const post = scratchingPost.clone(false);
      scene.add(post);
      use([post]);
      stage.remove = post;
      post.position.set(0.21, scratchingPost.position.y, 0);
      a.clawSite = clawSite('post', '', post, -0.054, -0.265, 0, -side);
      place(a, 0.156 - 0.316, 0, side);
      faceClaws(a);
      break;
    }
    case 'ball':
    case 'mouse': {
      const saved = [ballOwner, vel, shots, ballSkyDrop, mouseMode, mouseDir, scamper];
      stage.restore = () => { [ballOwner, vel, shots, ballSkyDrop, mouseMode, mouseDir, scamper] = saved; };
      mouseMode = kind === 'mouse';
      use([mouseMode ? mouseToy : ball, ballAO], mouseMode ? [ball] : []);
      ballOwner = a;
      vel = V();
      ballSkyDrop = false;
      shots = scamper = 0;
      mouseDir = side;
      ball.position.set(0.26, mouseMode ? 0.03 : 0.04, 0);
      ball.rotation.set(0, 0, 0);
      if (mouseMode) mouseToy.rotation.set(0, side, 0);
      place(a, -0.57, 0, side);
      act(a, 'stalk', 1.1);
      stage.before = throwStep;
      break;
    }
    case 'knock':
    case 'bump': {
      // Copy the bookcase without its props. A broken or missing vase in
      // the room must remain broken after watching the intact one here.
      const bump = kind === 'bump';
      const source = shelfProps.find(p => p.id === (bump ? 'vase' : 'toy'));
      const { shelf, top } = source.spot;
      const copy = shelf.clone(false);
      for (const o of shelf.children) {
        if (!shelfProps.some(p => o === p.group || o === p.shadow)) copy.add(o.clone());
      }
      scene.add(copy);
      const g = group(copy);
      g.position.copy(source.home);
      for (const o of source.group.children) {
        const child = o.clone();
        if (o === source.bouquet || o === source.water) child.visible = true;
        g.add(child);
      }
      use([copy], [g]);
      stage.remove = copy;
      const p = { ...source, state: 'ready', group: g, world: copy };
      place(a, top.x, top.z, yaw(top, p.target) + (bump ? p.side * 0.42 : 0));
      a.p.y = top.y;
      a.place = p.spot;
      startKnock(a, p, bump ? 'bump' : 'paw');
      stage.after = () => shelfMotion(p);
      break;
    }
    case 'punch': {
      const saved = [curious, tipX, tipZ, spinX, spinZ, visitorDrop];
      stage.restore = () => { [curious, tipX, tipZ, spinX, spinZ, visitorDrop] = saved; };
      use([visitor], [stalk, visitorAO]);
      visitorDrop = { falling: false };
      tipX = tipZ = spinX = spinZ = 0;
      visitor.position.set(0.244, 0, 0);
      visitor.rotation.y = side;
      visitorAO.position.y = 0.002;
      visitorAO.material.opacity = 0.73;
      place(a, -0.1, 0, side);
      curious = a;
      arriveVisitor(a);
      stage.before = toyStep;
      break;
    }
    case 'pet': {
      const saved = [handCat, handMat.opacity, camAngle];
      stage.restore = () => { [handCat, handMat.opacity, camAngle] = saved; };
      use([handRig], [handMesh, ...fingers.flatMap(({ finger, tip }) => [finger, tip])]);
      handCat = null;
      camAngle = 0;
      startHand(a);
      stage.after = (dt) => updateHand(a, dt);
      break;
    }
    case 'wand':
    case 'flick': {
      const saved = wandCat;
      stage.restore = () => { wandCat = saved; };
      use([wandRig], [handle, tassel, plumage, cord]);
      wandCat = null;
      startWand(a, kind);
      stage.after = (dt) => updateWand(a, dt);
      break;
    }
    case 'carry':
    case 'hug':
    case 'snatch':
    case 'tug': {
      const root = group(), model = plushModel('bunny');
      root.add(model);
      stage.remove = root;
      if (kind !== 'tug') use([root]);
      const p = { root, model, kind: 'bunny', height: 0.04, side: 0, biteAt: null, floorQ: rot(-side, 0) };
      if (kind === 'snatch') {
        place(b, -0.49, 0.15, side);
        if (clip.snatch === 'rear') place(a, -1.07, -0.31, 1.62);
        else if (clip.snatch === 'front') place(a, 1.14, 0.04, -2.23);
        else place(a, -0.36, -1.19, 0.58);
        b.plush = p;
        act(b, 'carry', 2);
        snatchPlush(a, b, clip.snatch, clip.outcome);
      } else if (kind === 'hug') {
        a.plush = p;
        a.hugPlan = planHug(a, p);
        act(a, 'plushNap', 30);
      } else if (kind === 'carry') {
        a.plush = p;
        root.position.set(0, p.height, 0.287);
        root.quaternion.copy(p.floorQ);
        act(a, 'plushPick');
        stage.before = () => {
          if (a.mode === 'plushPick' && p.biteAt != null && t - p.biteAt >= 1.55) go(a, V(0, 0, 2), 'carry');
        };
      } else {
        // Reserve both tracks on this stage. The tear must not borrow a
        // household toy or leave cotton on the floor outside the viewer.
        stage.remove = group();
        stage.remove.add(root);
        p.spare = { root: group(stage.remove) };
        p.puff = makeCottonPuff(stage.remove);
        const halves = [...model.children];
        use([root, p.spare.root], [...halves, ...halves.map(h => h.getObjectByName('stuffing')), p.puff, ...p.puff.children]);
        const half = (a.size + b.size) * 0.139 + 0.06;
        place(a, -half, 0, side);
        place(b, half, 0, -side);
        a.plush = p;
        a.partner = b;
        b.partner = a;
        a.social = b.social = 'plush';
        startPlushTug(a, b);
      }
      stage.posed = () => {
        posePlush([]);
        // After recording, the halves have separate parents even when
        // scrubbing back to a frame in which the cloth was still whole.
        if (p.spare && !p.side) {
          p.spare.root.position.copy(root.position);
          p.spare.root.quaternion.copy(root.quaternion);
          p.spare.root.scale.copy(root.scale);
        }
        if (p.puff?.visible) stepCottonPuff(p.puff);
      };
      break;
    }
    case 'snuggle': {
      a.catInterest = b.catInterest = 1;
      place(b, 0.12, 0, 0);
      act(b, 'nap', 30);
      b.sleepPlan.poses = null;
      b.since = -2;
      pose(b, 1);
      place(a, -0.154, 0.68, PI);
      const plan = planBackToBackNap(a, b);
      a.flock = { ...plan, leader: b, kind: 'snuggle' };
      go(a, plan.approach);
      stage.before = () => { if (a.flock) approachForNap(a, b, a.flock); };
      break;
    }
    case 'sitSnuggle': {
      a.catInterest = b.catInterest = 1;
      place(b, -0.08, 0, 0);
      act(b, 'sit', 30);
      b.since = -2;
      pose(b, 1);
      place(a, 0.32, -0.58, -0.12);
      const plan = planSideBySideSit(a, b);
      a.flock = { ...plan, leader: b, kind: 'snuggle' };
      go(a, plan.approach || plan.target);
      stage.before = () => {
        if (a.flock) approachForSit(a, b, a.flock);
        const bg = gazeState(b);
        bg.targetKey = 'demo:watch';
        bg.lockPoint.set(0.58 * sin((t - 2.6) * 1.15), 0.38 + 0.08 * sin(t * 1.7), 1.85);
        bg.lockUntil = t + 0.4;
      };
      break;
    }
    case 'burst':
    case 'tiptoe':
    case 'spat':
    case 'tease': {
      // Rotate the sleeper to keep the selected contact in view, with
      // the visitor always coming in across the frame.
      const paw = restingPaw(b);
      place(b, 0, 0, 0);
      act(b, 'roll', 12);
      const target = teaseSpots(b).find(spot => spot.part === $('reviewTarget').value);
      b.dir = b.heading = b.lastDir = b.root.rotation.y = paw * side - target.toward;
      target.toward = paw * side;
      target.contact.applyAxisAngle(V(0, 1, 0), b.dir);
      b.p.copy(ahead(target.contact, target.toward, 0.33 * a.size)).multiplyScalar(-0.5);
      target.contact.add(b.p);
      b.quietNap = true;
      b.rollPlan = [];
      b.since = -2;
      pose(b, 1);
      place(a, target.contact.x + paw * 0.51, target.contact.z, -paw * side);
      visitRestingCat(a, b, target);
      break;
    }
    case 'pursue':
      place(a, -1.72, 0, side);
      place(b, -0.83, 0, side);
      a.partner = b;
      b.partner = a;
      a.social = b.social = kind;
      // A short, repeatable glance and acceleration fit in the three-second clip.
      a.pursuit = b.pursuit = {
        start: t, since: t, index: 0,
        legs: [{ side: -1, dash: 1.41, follow: 1.65, delay: 0.17, glance: 0.72 }],
      };
      go(b, V(2.75, 0, -0.48), 'flee');
      go(a, b.p, 'pursue');
      break;
    case 'groom':
    case 'spar':
    case 'wrestle': {
      const spar = kind !== 'groom', gap = (spar ? 0.516 : 0.377) * (a.size + b.size) * 0.25;
      if (kind === 'wrestle') a.catInterest = b.catInterest = 1;
      place(a, -gap, 0, side);
      place(b, gap, 0, -side);
      a.partner = b;
      b.partner = a;
      a.social = b.social = spar ? 'spar' : 'groom';
      a.lead = true;
      b.lead = false;
      a.sparPaw = -1;
      b.sparPaw = 1;
      a.manualSpar = b.manualSpar = true;
      if (spar) {
        for (const c of cats) act(c, 'spar', sparDuration);
        if (kind === 'wrestle') {
          const beats = sparBeats.map(beat => ({ ...beat }));
          Object.assign(beats.at(-1), { dodge: 'lean', stumble: true });
          a.sparPlan = b.sparPlan = { beats, bout: reviewBout };
        }
      }
      else startGroom(a, b);
      break;
    }
    default:
      act(a, kind, duration);
  }
}

function clipPhase(kind, c) {
  const age = t - c.since;
  if (review.clip?.snatch) {
    if (c.snatch) {
      if (c.snatch.outcome !== 'take' && t - c.snatch.since >= c.snatch.hit - 0.15)
        return c.snatch.outcome === 'counter' ? 'Відбивається лапою' : 'Ухиляється';
      if (c.mode === 'tug') return 'Витягає зубами';
      if (t - c.snatch.since >= c.snatch.wait) return 'Стрибає збоку';
      return c.snatch.style === 'rear' ? 'Підкрадається ззаду' : 'Невинно підходить';
    }
    return review.clip.outcome === 'take' ? 'Тікає з іграшкою' : 'Не вдалося відібрати';
  }
  if (c.prank) {
    const { phase, fall, hit } = c.prank;
    if (phase === 'swoop') return hit ? 'Не очікує нападу' : 'Стрибає згори';
    if (phase === 'approach') return 'Підкрадається збоку';
    if (phase === 'spring') return 'Стрибає знизу';
    if (phase === 'tap') return hit ? 'Здригається й заточується' : 'Простягає лапу';
    return fall === 'both' ? 'Падіння вдвох' : fall ? 'Ступає повз опору' : 'Приземляється';
  }
  if (review.clip?.prank && c.mode !== 'spar') return c.mode === 'meet' ? 'Скорочує відстань' :
    c.mode === 'flee' ? 'Тікає першим' : 'Переводить подих';
  if (review.clip?.prank && c.mode === 'spar') return age < 1.1 ? 'Вигинає спину' : 'Сердито б’є у відповідь';
  if (c.wrestle) {
    const u = c.grip?.u ?? t - c.wrestle.start;
    return u < 0.23 ? 'Скорочує відстань' : u < 0.34 ? 'Кладе лапу на плече' : u < 0.7 ? 'Перекочується на бік'
      : u < 1.22 ? 'Відбивається задніми лапами' : u < 1.71 ? 'Відстрибує' : 'Міряються поглядами';
  }
  switch (kind) {
    case 'tower':
    case 'steps':
      if (c.flight?.bridge) return 'Переступає на сходинку';
      if (c.flight) return jumpPhase(c);
      return c.mode === 'highNap' ? 'Згортається нагорі' : !c.place ? 'Випрямляється' : 'Дивиться на наступну сходинку';
    case 'bed': return c.flight ? 'Переступає через край' : 'Перепочинок';
    case 'litter': return t < LITTER_IN ? 'Переступає через край' : t < LITTER_READY ? 'Повертається'
      : t < LITTER_READY + 1.7 ? 'Риє наповнювач' : t < LITTER_READY + 5.7 ? 'Присідає' : t < LITTER_EXIT ? 'Загрібає' : 'Виходить';
    case 'rub': return c.mode === 'call' ? 'Підбігає' : c.mode === 'rub' ? 'Тулиться боком' : 'Підводить голову';
    case 'rain': return dropReach(c) > 0.5 ? 'Торкнутися краплі' : 'Стежить за краплями';
    case 'bird': return t < 1.75 ? 'Помічає пташку' : t < 5.1 ? 'Дивиться на пташку' : 'Стежить за польотом';
    case 'thunder': return t < c.flinchAt ? 'Нашорошує вуха' : c.mode === 'startle' ? 'Здригається' : 'Пригинається';
    case 'sit': return age < 0.52 ? 'Сідає' : 'Сидить і озирається';
    case 'loaf': return age < 0.86 ? 'Підгортає лапи' : 'Буханець';
    case 'sideSit': return age < 0.86 ? 'Зсуває таз' : 'Кладе лапи набік';
    case 'listen': return age < 1.14 ? 'Лягає на бік' : age > 6.36 ? 'Підіймається' : 'Дослухається';
    case 'roll': {
      const move = c.rollPlan.find((m) => age >= m.start && age < m.start + m.length);
      return { turn: 'Лягає горілиць', across: 'Перевертається', rub: 'Чухає спину об підлогу', peek: 'Підводить голову', stretch: 'Витягує лапи' }[move?.kind]
        || (age > c.timer - 1.04 ? 'Підіймається' : 'Лягає на бік');
    }
    case 'nap': return c.mode === 'napCircle' ? 'Кружляє на місці' : age < 1 ? 'Згортається клубочком' : 'Спати';
    case 'stretch': return age < 1.85 ? 'Простягає лапу' : age < 3.25 ? 'Вигинає спину' : 'Позіхає';
    case 'tail': return 'Махає хвостом';
    case 'stare': return 'Вдивляється вгору';
    case 'flehmen': return c.mode === 'sniff' ? 'Нюхає' : 'Прочиняє рота';
    case 'eat': return age < 0.46 ? 'Опускає голову' : 'Їсть смаколик';
    case 'drink': return age < 0.6 ? 'Нахиляється до блюдця' : 'Хлебче язиком';
    case 'box': return c.mode === 'boxin' ? 'Перелазить через край' : c.mode === 'boxsleep' ? 'Згортається в коробці'
      : age < BOX_WAKE ? 'Підіймається' : age < BOX_EXIT ? 'Повертається' : 'Вилазить із коробки';
    case 'shoji': {
      if (!atShoji(c)) return 'Розглядає дірку';
      const { action, pass, hit, land, peek } = c.clawSite;
      if (age < hit) {
        if (action === 'jump') return age < 0.51 ? 'Припадає до землі' : 'Високо стрибає';
        if (action === 'climb') return age < 0.58 ? 'Чіпляється лапами' : 'Вилізти';
        if (action === 'face') return 'Наближає мордочку';
        if (pass.index && age < hit - 0.16) return 'Іде до сусідньої секції';
        return 'Простягає лапу';
      }
      if (age < hit + 0.18) return 'Папір рветься';
      if (action === 'face') return age < hit + peek ? 'Зазирає всередину' : 'Витягає голову';
      if (action === 'punch') return 'Забирає лапу';
      if (age < land) return action === 'climb' ? 'Зісковзує' : 'Зістрибує';
      return age < land + 0.33 ? 'Приземляється' : 'Розглядає дірку';
    }
    case 'claw': return age < rakeStart ? 'Стає дибки' : age < rakeStart + rakeCount(c) * rakeBeat ? 'Точить кігті по черзі' : 'Опускає передні лапи';
    case 'ball':
    case 'mouse': return c.flight ? jumpPhase(c) : c.mode === 'stalk' ? 'Цілиться' : c.mode === 'bat' ? 'Відбиває лапою' : 'Проводжає поглядом';
    case 'punch': return age < 1.2 ? 'Легко торкається' : age < 2.2 ? 'Робить крок назад' : age < 3.73 ? 'Б’є згори' : 'Змахує збоку';
    case 'knock':
    case 'bump': return age > swatTime ? 'Стежить за падінням' : age < 1.17 ? 'Легко торкається' : kind === 'knock' ? 'Змітає лапою' : 'Штовхнути плечем';
    case 'flick': return c.feather.stroke ? 'Тягнеться до пір’їнки' : 'Стежить за пір’їнкою';
    case 'wand': return cheekContact(age) > 0.4 ? 'Тулиться щічкою' : 'Дивиться на пір’їнку';
    case 'pet': return c.handPress > 0.3 ? 'Треться об руку' : 'Дивиться на руку';
    case 'carry': return c.mode === 'carry' ? 'Несе в зубах' : c.plush.biteAt == null ? 'Наближає мордочку' : 'Піднімає зубами';
    case 'hug': return age < 1.15 ? 'Лягає на бік' : age < 1.62 ? 'Пригортає до себе' : 'Засинає в обіймах';
    case 'tug':
      if (c.mode === 'plushRecoil') return age < 0.18 ? 'Шов розходиться' : 'Переступає з клаптиком у зубах';
      if (age < 0.86) return age < tugGripTime ? 'Хапають з обох боків' : 'Тягнуть кожен до себе';
      if (age < 1.42) return 'Задкує й тягне';
      if (age < 1.88) return 'Трясе головою';
      return age < 2.52 ? 'Суперник тягне до себе' : age < 2.95 ? 'Викручується й тягне' : 'Обоє впираються';
    case 'groom': return age < 0.55 ? 'Наближає мордочку' : groomFrame(c, age)?.rest > 0.3 ? 'Знову тулиться щічкою' : 'Вилизує шерсть';
    case 'snuggle': return c.mode !== 'nap' ? 'Підходить ближче' : age < 1.05 ? 'Притуляється спиною' : 'Сплять в обіймах';
    case 'sitSnuggle': return c.mode !== 'sit' ? 'Підходить збоку' : age < 0.85 ? 'Сідають пліч-о-пліч' : 'Разом дивляться вдалечінь';
    case 'burst':
    case 'tiptoe': {
      if (c.mode === 'meet') return 'Підходить до сонька';
      if (c.mode !== 'tease') return 'Рвучко розвертається';
      const taps = c.visitPlan.taps;
      if (kind === 'tiptoe') return age < 0.54 ? 'Відступає й завмирає' : age < taps[0].at + 0.08 ? 'Простягає лише лапу' : 'Різко забирає лапу';
      return flurryPhase(c.visitPlan, age);
    }
    case 'spat':
      if (c.mode === 'flee') return 'Тікає від розлюченого друга';
      if (c.mode === 'spar') return age < 1.1 ? 'Шиплять одне на одного' : 'Обмінюються ударами лап';
      if (c.retaliating) return 'Наздоганяє й стає навпроти';
      if (c.mode === 'tease' && age >= c.visitPlan.taps[1].at)
        return teaseFrame(c, age).angry ? 'Сердито б’є у відповідь' : 'Знову дражнить';
      // Fall through to the ordinary first visit.
    case 'tease': return c.mode === 'meet' ? 'Підходить до сонька' : c.mode !== 'tease' ? 'Відходить' : age < 0.75 ? 'Простягає лапу' : 'Відмахується';
    case 'pursue':
      if (!c.partner) return 'Зупиняється';
      return abs(pursuitGlance(c.partner)) > 0.3 ? 'Втікач озирається' : 'Наздоганяє';
    case 'spar':
    case 'wrestle': {
      if (age < 1.05) return 'Вигинає спину';
      if (kind === 'spar' && age > 1.61 && age < 1.84) return 'Підіймає тулуб';
      const beat = (c.sparPlan?.beats ?? sparBeats).find(({ at }) => age >= at - 0.105 && age < at + 0.068);
      if (beat?.stumble || (kind === 'wrestle' && age > 2.35)) return 'Ухиляється й заточується';
      if (beat?.dodge) return beat.dodge === 'duck' ? 'Пригинає голову' : 'Відхиляється';
      if (beat?.late) return 'Отримує удар';
      if (beat) return beat.kind === 'bat' ? 'Змахує збоку' : 'Б’є згори';
      return 'Міряються поглядами';
    }
  }
}
