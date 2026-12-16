// In-bundle checks of rendered joints, not just the action labels.
export function checkPetting() {
  seed = 559;
  const c = selected;
  c.blink = Infinity; // Observe the eyelids' response to contact in isolation.
  const check = (ok, message) => {
    if (!ok) throw Error(message + ' at ' + t.toFixed(3));
  };
  const toe = (i) => V((i ? 1 : -1) * 0.044, 0.019, 0.127).applyMatrix4(c.m[9 + 4 * i]);
  const eye = () => V().setFromMatrixColumn(c.m[42], 1).length();
  const step = () => {
    update(1 / 60);
    pose(c, 1 / 60);
    check(c.m.every((bone) => bone.elements.every(Number.isFinite)), 'invalid joint');
    const wrist = V(-0.044, 0.057, 0.119).applyMatrix4(c.m[8]);
    check(abs(wrist.distanceTo(toe(0)) - 0.039) < 0.005, 'paw stretched away from wrist');
  };
  startHand(c);
  let touching = 0, pausedStroke = false, resumed = false;
  for (let i = 0; i < 420; i++) {
    step();
    const h = c.petHand;
    check(max(toe(0).y, toe(1).y) < 0.023, 'lifted a paw during a stroke');
    check(h.pad.distanceTo(c.head) >= 0.058, 'hand inside the head');
    if (c.handPress > 0.93) {
      touching++;
      check(eye() < 0.12 && c.head.x * h.side > 0, 'missing cheek rub');
      check(h.pad.distanceTo(c.head) < 0.079, 'pressing against air');
      check(handRig.position.distanceTo(c.root.localToWorld(h.pad.clone())) < 0.001, 'misaligned fingers');
      if (pausedStroke) resumed = true;
    } else if (touching && eye() > 0.75) pausedStroke = true;
  }
  check(touching > 90 && resumed && eye() > 0.8, 'missing pause, second rub or release');

  // Drag on the follow camera, hold at paw height, then pull away.
  paused = false;
  focusMode(true);
  camAngle = c.dir;
  resetView = true;
  view(0.1);
  const dragTo = (x, y) => {
    const p = c.root.localToWorld(V(x, y, 0.258)).project(camera);
    moveHand({ clientX: ((1 + p.x) * innerWidth) / 2, clientY: ((1 - p.y) * innerHeight) / 2 });
  };
  dragTo(-0.085, 0.18);
  for (let i = 0; i < 40; i++) step();
  check(toe(0).distanceTo(c.petHand.pad) < 0.035 && toe(1).y < 0.023, 'unsupported or missed paw touch');
  dragTo(0.22, 0.43);
  for (let i = 0; i < 45; i++) {
    step();
    check(toe(1).y < 0.023, 'swapped the raised paw');
  }
  check(toe(0).y < 0.023 && eye() > 0.8 && c.handPress < 0.01, 'still petting after withdrawal');
  releaseHand();
  act(c, 'wait', 2);
  check(!handRig.visible && !c.petHand && !handCat, 'hand survived interruption');
}

export function checkThunder() {
  climate.off = false;
  latest = -1e9;
  const c = selected;
  c.boldness = 0.5;
  c.thunderSense = 1;
  const check = (ok, message) => {
    if (!ok) throw Error(message + ' at ' + t.toFixed(3));
  };
  const advance = (frames) => {
    for (let i = 0; i < frames; i++) {
      update(1 / 60);
      pose(c, 1 / 60);
      check(c.m.every((m) => m.elements.every(Number.isFinite)), 'invalid frightened pose');
      if (c.cower > 0.5) {
        for (let i = 0; i < 2; i++) {
          const elbow = V(i ? 0.044 : -0.044, 0.127, 0.069).applyMatrix4(c.m[7 + i * 4]);
          check(elbow.y > 0.02, 'elbow through floor');
        }
      }
    }
  };
  act(c, 'wait', 30);
  seeLightning();
  hearThunder(0);
  check(c.mode === 'wait' && !c.thunder, 'ran from a flash or distant rumble');
  const origin = c.p.clone();
  seed = 1;
  hearThunder(0.67);
  advance(60);
  check(c.mode === 'freeze' && c.head.y > 0.23, 'expected a tense, upright pause');
  const head = c.head.clone();
  const tip = () => V(0, 0, -0.35).applyMatrix4(c.m[38]);
  const tail = tip();
  advance(24);
  check(head.distanceTo(c.head) < 0.003 && tail.distanceTo(tip()) < 0.005, 'idle motion during freeze');
  advance(Math.ceil((c.timer - (t - c.since)) * 60) + 1);
  check(!c.thunder && c.mode === 'wait', 'did not recover from freeze');

  c.startledAt = -Infinity;
  seed = 9;
  hearThunder(0.67);
  advance(78);
  const chest = V(0, 0.214, 0.115).applyMatrix4(c.m[2]);
  check(c.mode === 'cower' && c.head.y < chest.y && tip().y < 0.04, 'missing low, tucked posture');
  check(c.p.distanceTo(origin) < 0.001, 'moved during stationary fear responses');
  const since = c.since;
  advance(Math.floor((c.timer - (t - since) - 0.2) * 60));
  hearThunder(1);
  check(c.since === since && c.timer > t - since + 1, 'restarted or ignored a clap while cowering');
  doAction('pet');
  check(!c.thunder && c.mode === 'pet', 'player could not interrupt fear');
  advance(65);
  check(c.fright < 0.08 && c.cower < 0.01, 'fear pose stuck after interruption');

  disconnect(c);
  act(c, 'wait', 30);
  latest = c.startledAt = -Infinity;
  c.boldness = 0.1;
  c.thunderSense = 1.4;
  seed = 1;
  hearThunder(1);
  let firstGoal, checked = false, turned = false;
  for (let i = 0; i < 900; i++) {
    advance(1);
    if (!firstGoal && c.mode === 'flee') {
      firstGoal = c.goal.clone();
      hearThunder(1);
      check(c.mode === 'flee' && c.goal.equals(firstGoal), 'another clap restarted a dash');
    }
    if (c.mode === 'hesitate') checked = true;
    if (checked && (c.mode === 'flee' || c.mode === 'boxwalk') && range(c.goal, firstGoal) > 0.15) turned = true;
    if (c.mode === 'hide' || tucked(c)) break;
    check(valid(c.p), 'escaped the room');
  }
  check(checked && turned && (c.mode === 'hide' || tucked(c)), 'dash did not lead to cover');
}
