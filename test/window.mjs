// Run against the real sky, skinned model and window menu in an offline page.
export function checkWindow() {
  seed = 402;
  climate.off = false;
  const c = selected;
  cats = [c];
  requested = 1;
  latest = -Infinity;
  c.blink = Infinity;
  const check = (ok, message) => {
    if (!ok) throw Error(message + ' at ' + t.toFixed(3));
  };
  function advance(frames) {
    for (let i = 0; i < frames; i++) {
      skyTick(1 / 60);
      update(1 / 60);
      pose(c, 1 / 60);
      check(c.m.every((m) => m.elements.every(Number.isFinite)), 'invalid joint');
    }
  }
  function weather(hour, name) {
    Object.assign(outside, { clockMode: 'manual', fixedHour: hour, fixedDay: 350, weatherMode: name });
    setWeather(name, true);
    if (name === 'clear') outside.cloud = weathers.clear.cloud = 0.1;
    skyTick(0);
  }
  // Compare the same needs and random decisions on both sides of dawn.
  function playAt(hour) {
    weather(hour, 'clear');
    seed = 42;
    act(c, 'wait', 30);
    Object.assign(c.needs, { play: 0.29, hunger: 0.1, sleep: 0.1, curiosity: 0.1, affection: 0.1, perch: 0.1 });
    const chosen = chooseNeedAction(c);
    disconnect(c);
    return chosen;
  }
  check(!playAt(0) && !playAt(12) && playAt(7) && playAt(17), 'missing crepuscular preference');
  weather(12, 'clear');
  check(sunny(V(-1, 0, -1.8)), 'missed sunlit floor');
  check(!sunny(V(-0.47, 0, -1.8)), 'sun through the vertical frame');
  check(!sunny(V(-1.45, 0, -1.25)), 'sun through the plant');

  // NASA phase table for December 2026, in UTC. Allow for the simplified orbit.
  for (const [day, h, m, fraction] of [[9, 0, 52, 0], [17, 5, 43, 0.5], [24, 1, 28, 1], [30, 18, 59, 0.5]]) {
    outside.day = day + 334;
    outside.utc = Date.UTC(2026, 11, day, h, m);
    outside.hour = 0;
    skyLights(false);
    check(abs(outside.moonLit - fraction) < 0.04, 'wrong lunar phase');
    check(abs(skyUniforms.moonLightDir.value.length() - 1) < 1e-6, 'invalid moon illumination');
    if (fraction === 0) check(outside.moonEl < 0 && sun.intensity === 0, 'new moon lit the room');
    if (fraction === 1) check(outside.moonEl > 0 && sun.intensity > 0.29, 'no full moon at midnight');
  }
  outside.clockMode = 'fast';
  outside.fixedHour = 23.99;
  skyTick(0);
  const before = outside.utc;
  skyTick(0.2);
  check(abs(outside.utc - before - 72000) < 2 && outside.day === 351, 'midnight reversed the lunar clock');
  outside.clockMode = 'live';
  skyTick(0);
  check(outside.daysAhead === 0, 'live time kept the simulated date');

  function watch(hour, name, kind) {
    weather(hour, name);
    $('outside').open = true;
    $('watchWindow').click();
    check(!$('outside').open && c.mode === 'windowWalk', 'window command');
    for (let i = 0; i < 900 && c.mode === 'windowWalk'; i++) advance(1);
    check(c.mode === 'windowWatch' && c.windowKind === kind, 'could not reach window for ' + kind);
  }
  watch(11, 'clear', 'bird');
  advance(132);
  check(sparrow.bird.visible && c.voiceKind === 'chirp' && c.voicePulses > 1, 'no bird chatter');
  const firstLook = c.look;
  advance(102);
  check(gazeState(c).starePoint.equals(sparrow.bird.position) && abs(c.look - firstLook) > 0.1, 'missed bird hop');

  watch(11, 'rain', 'rain');
  advance(90);
  const high = c.pitch;
  advance(141);
  const target = gazeState(c).starePoint, drop = glassUniforms.watchedDrop.value;
  check(!sparrow.bird.visible && c.pitch > high + 0.45, 'did not follow the drip down');
  check(hypot(target.x - pane.left - drop.x, target.y - pane.bottom - drop.y) < 1e-6, 'looking away from rendered drop');
  const toe = V(0.044 * c.windowPaw, 0.019, 0.127).applyMatrix4(c.m[c.windowPaw > 0 ? 13 : 9]);
  toe.multiplyScalar(c.size).applyQuaternion(c.root.quaternion).add(c.p);
  check(toe.distanceTo(target) < 0.025 && toe.z > pane.z, 'paw missed the drop or went through the glass');
  doAction('call');
  advance(1);
  check(drop.x < 0 && c.mode === 'call', 'window kept control after a command');
  advance(145);
  check(c.p.z > -2.075, 'trapped between the box and plant');
  watch(23, 'clear', 'sky');
  advance(30);
  check(!sparrow.bird.visible && c.pitch < -0.3, 'night sky');

  // Compare actual eye, pupil and tail transforms. A flash alone must not
  // start a fear reaction, and a clap must not stretch the tail lengthwise.
  disconnect(c);
  act(c, 'wait', 30);
  latest = -Infinity;
  const width = () => V().setFromMatrixColumn(c.m[48].clone().multiply(eyes[0].matrix), 0).length();
  const open = () => V().setFromMatrixColumn(c.m[42], 1).length();
  const radius = () => V().setFromMatrixColumn(c.m[32], 0).length();
  advance(90);
  const dark = width();
  seeLightning(true);
  advance(6);
  check(open() < 0.1 && !c.thunder && abs(radius() - 1) < 1e-6, 'flash did not isolate the blink');
  advance(12);
  check(open() > 0.8 && width() < dark * 0.55, 'no constriction after blink');
  weather(12, 'clear');
  advance(120);
  const bright = width();
  check(bright < dark * 0.8, 'no daylight response');
  c.boldness = 0.1;
  c.thunderSense = 1.4;
  hearThunder(1);
  advance(38);
  check(width() > bright * 1.45 && radius() > 1.6, 'no dilation or puffed tail');
  check(abs(V().setFromMatrixColumn(c.m[32], 2).length() - 1) < 1e-6, 'tail got longer');
  doAction('pet');
  advance(200);
  check(radius() < 1.08 && abs(width() - bright) < 0.08, 'expression did not recover');
}
