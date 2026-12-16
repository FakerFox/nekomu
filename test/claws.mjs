// Run against the live room, using the same menu and time step as a player.
export function checkClaws() {
  seed = 71;
  const [c, other] = cats;
  cats = [c];
  requested = 1;
  const check = (ok, msg) => {
    if (!ok) throw Error(msg + ' (' + c.mode + ' at ' + t.toFixed(3) + ')');
  };
  function until(done) {
    for (let i = 0; i < 960 && !done(); i++) {
      update(1 / 60);
      pose(c, 1 / 60);
      check(c.m.every((m) => m.elements.every(Number.isFinite)), 'invalid joint');
      if (c.mode === 'claw') {
        for (const s of [-1, 1]) {
          const bone = s > 0 ? 12 : 8;
          const wrist = V(s * 0.044, 0.057, 0.119).applyMatrix4(c.m[bone]);
          const toe = V(s * 0.044, 0.019, 0.127).applyMatrix4(c.m[bone + 1]);
          check(wrist.distanceTo(toe) < 0.045, 'stretched wrist on lift or withdrawal');
        }
      }
    }
    check(done(), 'timeout');
  }
  const age = (seconds) => until(() => t - c.since >= seconds);
  function visit(kind) {
    const button = document.querySelector('[data-claw="' + kind + '"]');
    button.closest('details').open = true;
    button.click();
    check(!button.closest('details').open && !overview, 'claw menu');
    until(() => c.mode === 'claw');
    const site = c.clawSite;
    check(site.kind === kind, 'wrong target');
    const paw = (s) => {
      const toe = V(s * 0.044, 0.019, 0.127).applyMatrix4(c.m[s > 0 ? 13 : 9]);
      return site.surface.worldToLocal(c.root.localToWorld(toe));
    };
    age(0.8);
    check(site.mendAt === null, 'damage before contact');
    const hind = c.paws[2].position.clone();
    const first = c.clawFirst;
    age(1.09);
    check(paw(first).y < -0.04 && paw(-first).y > 0.04, 'missing first stroke at ' + kind);
    age(1.32);
    check(paw(-first).y < -0.04 && paw(first).y > 0.04, 'paws did not alternate');
    check(abs(paw(-first).z) < 0.023 && hind.distanceTo(c.paws[2].position) < 0.002, 'poor contact');
    return site;
  }

  const post = visit('post');
  check(c.p.x + 0.16 * c.size < tower.position.x - 0.305, 'paws inside tower base');
  check(!post.damage && post.mendAt === null, 'sisal should stay intact');
  until(() => c.mode !== 'claw');
  until(() => valid(c.p));
  const wall = visit('wall');
  check(inWallGap(c.p) && wall.tracks.size === 2 && !wall.torn, 'missed wall');
  const wallDue = wall.mendAt;
  const boards = visit('floor');
  check(valid(c.p) && wallDue === wall.mendAt && boards.damage.visible, 'failed to leave wall');
  const sofa = visit('sofa');
  const due = sofa.mendAt;
  check(due > t + 119 && due < t + 210, 'wrong repair delay');
  check(!sofa.torn && sofa.damage.visible, 'no scratches before rip');
  // Recall the cat mid-bout. Repeated scratching of damaged cloth will tear it.
  doAction('call');
  check(c.mode === 'call', 'claw command ignored interruption');
  until(() => range(c.p, sofa.center) > 0.65);
  doAction('claw', 'sofa');
  until(() => c.mode === 'claw' && sofa.torn);
  check(sofa.tear.visible && cottonPuffs.some((p) => p.visible), 'no stuffing');
  const pull = t - c.since - (rakeStart + ripBeat * rakeBeat);
  check(pull >= 0.5 * rakeBeat && pull < 0.6 * rakeBeat, 'seam split before the loaded stroke');
  const chest = () => V(0, 0.214, 0.115).applyMatrix4(c.m[2]).z;
  const loaded = chest();
  age(tearAt + 0.14);
  check(chest() < loaded - 0.015, 'shoulders did not pull back after the tear');
  status();
  check($('state').textContent.includes('破れた'), 'missing tear label');
  age(4.5);
  check(sofa.mendAt === due, 'repeat visit postponed repair');

  // The cushion must be reached by jumping to a free seat.
  cats.push(other);
  requested = 2;
  other.p.copy(spots[0].top);
  other.place = spots[0];
  act(other, 'highNap', 200);
  const pillow = visit('cushion');
  check(c.place === spots[1] && pillow.spot === c.place && !c.reserved, 'wrong seat');
  if (!c.clawRip) doAction('claw', 'cushion');
  until(() => pillow.torn);
  doAction('sleep');
  check(c.mode === 'highNap' && c.place === pillow.spot, 'lost seat at interruption');
  check(other.mode === 'highNap' && other.place === spots[0], 'displaced sleeper');

  wall.mendAt = sofa.mendAt = t + 1;
  t += 2;
  mendClaws();
  check(wall.magic.visible && sofa.magic.visible && sofa.damage.scale.x < 1, 'no magic');
  check(pillow.torn && pillow.damage.scale.x === 1, 'another repair affected cushion');
  t += 220;
  mendClaws();
  for (const site of [wall, boards, sofa, pillow]) {
    check(!site.torn && !site.damage.visible && !site.magic?.visible && site.mendAt === null, 'incomplete repair');
  }

  // Let the normal autonomous choices lead to the new behaviour, without a menu.
  c.place = null;
  c.p.set(0, 0, 0);
  c.habit = lively;
  resetNeeds(c);
  seed = 1;
  act(c, 'wait', 1);
  next(c);
  check(c.mode === 'clawWalk' || (c.mode === 'climb' && c.onPerch), 'missing autonomous scratching');
}
