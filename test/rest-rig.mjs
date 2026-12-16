import { readFile } from 'node:fs/promises';
import { bundle } from '../scripts/bundle.mjs';

// Exercise the real geometry in a separate browser page without exposing the
// private rig, clock or these test functions in the downloadable simulator.
export async function checkRestRig(browser) {
  const page = await browser.newPage({ offline: true, viewport: { width: 640, height: 420 } });
  try {
    await page.setContent(await readFile(new URL('../src/index.html', import.meta.url), 'utf8'));
    await page.addScriptTag({ content: await bundle(`window.checkRest = ${checkRest.toString()};`) });
    await page.evaluate(() => window.checkRest());
    console.log('Ear bindings and rest poses passed.');
  } finally {
    await page.close();
  }
}

function checkRest() {
  paused = true;
  const check = (ok, message) => {
    if (!ok) throw new Error(message + ' at ' + t.toFixed(3));
  };
  const fur = fuzz.attributes;
  for (const [i, ear] of ears.entries()) {
    let expected = 0,
      attached = 0;
    ear.traverse((o) => {
      if (o.material === strand) expected += o.geometry.attributes.position.count;
    });
    for (let j = 0; j < fur.position.count; j++) {
      if (fur.skinIndex.getX(j) !== 40 + i) continue;
      check(fur.skinWeight.getX(j) === 1 && fur.position.getX(j) > 0 === (i === 1), 'wrong pinna');
      attached++;
    }
    check(expected > 0 && attached === expected, 'detached ear strands');
  }

  // Exercise both directions of the roll, including the heavier body shape.
  for (const c of [cats[0], cats[3]]) {
    c.alertUntil = 0;
    c.blink = Infinity;
    const step = (frames) => {
      for (let f = 0; f < frames; f++) {
        t += 1 / 60;
        pose(c, 1 / 60);
        check(
          c.m.every((m) => m.elements.every(Number.isFinite)),
          'invalid transform',
        );
      }
    };
    act(c, 'wait', 1);
    step(60);
    act(c, 'listen', 7.4);
    step(33);
    check(
      V(0, 0.221, -0.129).applyMatrix4(c.m[0]).y < V(0, 0.214, 0.115).applyMatrix4(c.m[2]).y,
      'pelvis should settle first',
    );
    step(74);
    const cheek = c.head.y;
    check(cheek < 0.065 && max(abs(c.earFocus0), abs(c.earFocus1)) > 0.1, 'ear should move before head');
    step(33);
    check(c.head.y > cheek + 0.035, 'expected head lift');
    step(153);
    check(c.head.y < 0.065 && max(abs(c.earFocus0), abs(c.earFocus1)) > 0.05, 'ear-only response');
    step(44);
    const side = c.id % 2 ? -1 : 1;
    hear(c, c.p.clone().add(V(side, 0, 0).applyQuaternion(rot(0, c.dir))), 0.73);
    step(5);
    check(c.head.y < 0.065 && side * (c.earFocus0 + c.earFocus1) > 0.25, 'sound should turn ear first');
    step(23);
    check(c.head.y > 0.093 && side * c.listenYaw > 0.4, 'head should follow sound');

    act(c, 'roll', 6.1);
    step(144);
    const chest = () => V(0, 1, 0).transformDirection(c.m[2]);
    check(chest().y < -0.95, 'belly should face up');
    const axis = chest();
    act(c, 'roll', 6.1);
    step(1);
    check(axis.dot(chest()) > 0.99, 'repeat command rewound the roll');
    step(56);
    check(abs(chest().y) < 0.32, 'expected return to the flank');
    step(117);
    check(c.head.y > 0.104, 'should lift head before standing');
    act(c, 'wait', 1);
    step(60);
    check(!c.recline && chest().y > 0.95, 'interrupted rest did not unwind');
    act(c, 'roll', 6.1);
    step(145);
    act(c, 'wait', 1);
    step(1);
    check(chest().y < -0.8, 'interruption snapped to standing');
    step(50);
    check(!c.recline && chest().y > 0.95, 'roll should unwind after interruption');

    act(c, 'tail', 5.6);
    step(60);
    const angles = [22, 38].map(() => []);
    for (let n = 0; n < 32; n++) {
      step(6);
      [22, 38].forEach((bone, i) => angles[i].push(V(0, 0, -1).transformDirection(c.m[bone]).x));
    }
    const [base, tip] = angles.map((a) => Math.max(...a) - Math.min(...a));
    check(tip > 0.2 && base < tip * 0.5, 'tail tip should move independently');
  }
}
