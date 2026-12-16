// Exercise the steep shelf jumps and the short transfer into the bed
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
      for (const [i, to] of route.entries()) {
        const from = route[i - 1];
        const start = from?.top ?? to.base;
        const boards = route.slice(i, i + 2);
        const bed = to === route.at(-1);
        const check = (ok, reason) => {
          if (!ok) throw Error((route === wallSteps ? 'wall' : 'tower') + ' ' + i + ' × ' + size + ' ' + reason);
        };
        c.p.copy(start);
        c.place = from;
        c.reserved = to;
        c.ground = null;
        c.dir = c.heading = c.root.rotation.y = yaw(c.p, to.top);
        resetSlip(c);
        act(c, 'wait', 1);
        pose(c, 1);
        launch(c, to.top, 'up');
        let airborne = false, supported = false, split = false;
        for (let frame = 0; frame < 180; frame++) {
          t += dt;
          jumpTick(c, dt);
          if (!c.flight) break;
          strideTick(c, dt, 0);
          pose(c, dt);
          airborne ||= c.mode === 'air';
          if (bed) {
            const poseFrame = leapFrame(c);
            const heights = [0, 1, 2, 3].map((l) => c.p.y + leapLeg(c, l, poseFrame).toe.y * size);
            const above = heights.map((y) => Math.abs(y - to.top.y) < 0.002);
            const below = heights.map((y) => Math.abs(y - start.y) < 0.002);
            supported ||= above[0] && above[1] && below[2] && below[3];
            split ||= supported && above[2] !== above[3];
            check(above.some(Boolean) || below.some(Boolean), 'lost all support on the low step');
          }
          // Sample the skinned surface, including ears, face, wrists and
          // toes. Checking the root trajectory alone misses lip strikes.
          for (let k = frame % 13; k < vertices; k += 13) {
            c.model.getVertexPosition(k, p).multiplyScalar(size).applyQuaternion(c.root.quaternion);
            p.add(c.p);
            // The nose can hit the *next* pad when the shoulders sink.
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
        check(bed ? !airborne && supported && split : airborne, 'wrong transfer sequence');
      }
    }
  }
}
