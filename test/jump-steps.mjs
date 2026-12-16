// Exercise the steep shelf jumps and the short transfer at the bed
// without a visitor or an occupant changing the route.
export function checkStepJumps() {
  const c = cats[0];
  const dt = 1 / 120;
  const p = V();
  c.model.geometry = modelLow;
  const vertices = modelLow.attributes.position.count;
  for (const size of [0.84, 1, 1.075]) {
    c.size = size;
    c.root.scale.setScalar(size);
    for (const route of [wallSteps, platforms]) {
      const ascent = route.map((to, i) => [route[i - 1], to, 'up']);
      const descent = route.slice(1).map((from, i) => [from, route[i], 'stepDown']);
      for (const [from, to, style] of [...ascent, ...descent]) {
        const start = from?.top ?? to.base;
        const boards = route.slice(to.level, to.level + 2);
        const lowStep = to === route.at(-1) || from === route.at(-1);
        const check = (ok, reason) => {
          const name = route === wallSteps ? 'wall' : 'tower';
          if (!ok) throw Error(name + ' ' + style + ' to ' + to.level + ' × ' + size + ' ' + reason);
        };
        c.p.copy(start);
        c.place = from;
        c.reserved = to;
        c.ground = null;
        c.dir = c.heading = c.root.rotation.y = yaw(c.p, to.top);
        resetSlip(c);
        act(c, 'wait', 1);
        pose(c, 1);
        launch(c, to.top, style);
        let airborne = false, supported = false, split = false;
        let forepawsFirst = false;
        for (let frame = 0; frame < 180; frame++) {
          t += dt;
          const previousY = c.p.y;
          jumpTick(c, dt);
          if (!c.flight) break;
          strideTick(c, dt, 0);
          pose(c, dt);
          check(c.m.every((m) => m.elements.every(Number.isFinite)), 'invalid rig at frame ' + frame);
          airborne ||= c.mode === 'air';
          if (style === 'stepDown' && c.mode === 'air') check(c.p.y < previousY, 'bounced up on descent');
          if (lowStep || style === 'stepDown') {
            const poseFrame = leapFrame(c);
            const heights = [0, 1, 2, 3].map((l) => c.p.y + leapLeg(c, l, poseFrame).toe.y * size);
            const arrived = heights.map((y) => Math.abs(y - to.top.y) < 0.002);
            const stayed = heights.map((y) => Math.abs(y - start.y) < 0.002);
            forepawsFirst ||= arrived[0] && arrived[1] && !arrived[2] && !arrived[3];
            if (lowStep) {
              supported ||= arrived[0] && arrived[1] && stayed[2] && stayed[3];
              split ||= supported && arrived[2] !== arrived[3];
              check(arrived.some(Boolean) || stayed.some(Boolean), 'lost all support on the low step');
            }
          }
          // Sample the skinned surface, including ears, face, wrists and
          // toes. Checking the root trajectory alone misses lip strikes.
          for (let k = frame % 13; k < vertices; k += 13) {
            c.model.getVertexPosition(k, p).multiplyScalar(size).applyQuaternion(c.root.quaternion);
            p.add(c.p);
            // Check the higher pad too. Watch the nose on the way up
            // and the hind paws and tail on the way down.
            for (const board of boards) {
              const dy = p.y - board.top.y;
              const cap = board === route.at(-1);
              if (dy >= -0.003 || dy < (cap ? -0.067 : -0.05)) continue;
              const x = p.x - board.top.x, z = p.z - board.top.z;
              const inside = route === wallSteps
                ? abs(x) < 0.176 && abs(z) < (cap ? 0.179 : 0.167)
                : hypot(x, z) < (cap ? 0.179 : 0.17);
              check(!inside, 'intersected board ' + board.level + ' at frame ' + frame);
            }
          }
        }
        check(!c.flight && c.place === to && c.p.equals(to.top), 'did not settle on target');
        check(lowStep ? !airborne && supported && split : airborne, 'wrong transfer sequence');
        if (style === 'stepDown') check(forepawsFirst, 'missed forepaw landing');
      }
    }
  }
}
