import assert from 'node:assert/strict';
import { bundle } from '../scripts/bundle.mjs';

// A real file origin so reload also exercises the browser's storage layer.
// Test hooks exist only in this injected copy of the simulator.
export async function checkHousehold(browser) {
  const page = await browser.newPage({ offline: true, viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  const source = await bundle(`
    paused = true;
    climate.off = true;
    window.prepare = ${prepare.toString()};
    window.verify = ${verify.toString()};
    window.snapshot = ${snapshot.toString()};
  `);
  try {
    await page.goto(new URL('../src/index.html', import.meta.url).href);
    await page.addScriptTag({ content: source });
    const before = await page.evaluate(() => window.prepare());
    await page.reload();
    await page.addScriptTag({ content: source });
    assert.deepEqual(await page.evaluate(() => window.snapshot()), before);
    await page.evaluate(() => window.verify());
    assert.deepEqual(errors, []);
    console.log('checkHousehold passed.');
  } finally {
    await page.close();
  }
}

function snapshot() {
  const c = pool[1];
  const p = c.favoritePlush;
  return {
    order: cats.map((o) => o.id),
    profile: [c.name, c.sex, c.size, c.nature, c.offset, c.pawBias, c.coat, c.catInterest, habitKey(c)],
    coat: [c.coatUniforms.baseCoat.value.getHex(), c.coatUniforms.catNo.value, c.coatUniforms.pattern.value],
    bond: catAffinity(c, pool[0]),
    favorite: [p.itemId, p.kind, p.side, p.model.getObjectByName('stuffing').visible],
  };
}

function prepare() {
  const [a, b] = cats;
  const half = plushModel('bunny').children[1];
  exposeStuffing(half, 1);
  b.plush = plushPiece('bunny', half, 1);
  keepPlush(b);
  releasePlush(b);
  $('editCats').click();
  document.querySelector('[data-cat="1"]').click();
  $('petName').value = 'あまぐり';
  $('petName').dispatchEvent(new Event('input'));
  document.querySelector('[data-coat="15"]').click();
  document.querySelector('[data-temper="cuddly"]').click();
  $('moveEarlier').click();
  $('savePets').click();
  if (cats[0] !== b || b.name !== 'あまぐり' || b.coatUniforms.pattern.value !== 2 ||
      habitKey(b) !== 'cuddly' || a.coat !== 0) throw Error('profile change leaked or missed');
  setAffinity(a, b, 0.45);
  nudgeAffinity(b, a, 0.125);
  return window.snapshot();
}

function verify() {
  seed = 799;
  const [b, a, third] = cats;
  const toy = b.favoritePlush;
  const check = (ok, msg) => { if (!ok) throw Error(msg + ' at ' + t); };
  function until(done) {
    for (let i = 0; i < 3000 && !done(); i++) {
      update(1 / 60);
      for (const cat of cats) pose(cat, 1 / 60);
      check(new Set(cats).size === cats.length, 'duplicated cat');
      check(cats.includes(selected) && isResident(selected), 'lost selection');
    }
    check(done(), 'door stalled');
  }
  check(b.id === 1 && toy.root.visible && toy.itemId && toy.side === 1, 'lost torn toy');
  check(catAffinity(a, b) === 0.575, 'lost last nudge');
  check(!a.favoritePlush && !third.favoritePlush, 'favorite transferred');
  check(seekFavorite(b, true), 'restored toy is unreachable');
  disconnect(b);
  for (const c of [a, b, third]) act(c, 'wait', 90);
  a.partner = b;
  b.partner = a;
  b.reserved = wallSteps[0];
  third.flock = { kind: 'snuggle', leader: b };
  $('editCats').click();
  $('sendOut').click();
  $('savePets').click();
  update(1 / 60);
  check(!a.partner && !b.partner && !b.reserved && !third.flock, 'stale links on exit');
  until(() => cats.length === 4);
  check(!b.root.visible && cats[0] === a && cats[1] === third, 'wrong cat left');
  check(!a.favoritePlush && catAffinity(a, third) === -0.8, 'identity followed array index');
  $('editCats').click();
  $('candidate').value = '1';
  $('welcomePet').click();
  $('moveEarlier').click();
  $('savePets').click();
  until(() => residents() === 5);
  check(cats[3] === b && b.favoritePlush === toy && !toy.claimedBy, 'lost individual on return');
  check(catAffinity(a, b) === 0.575 && habitKey(b) === 'cuddly', 'changed personality on return');

  // Replace everyone, then change the desired order during a crossing.
  homeOrder.unshift(...homeOrder.splice(98, 2));
  count(2);
  until(() => passenger?.mode === 'enter');
  [homeOrder[0], homeOrder[1]] = [homeOrder[1], homeOrder[0]];
  count(2);
  until(() => cats.length === 2 && residents() === 2);
  check(cats[0].id === 99 && cats[1].id === 98, 'lost requested order');
  status();
  const previous = selected;
  $('next').click();
  check(selected !== previous && isResident(selected), 'high ID skipped by selection');
  check(!cats.some((c) => c.favoritePlush), 'newcomer inherited toy');
}

export async function checkRosterUI(browser) {
  const page = await browser.newPage({ offline: true, viewport: { width: 360, height: 640 } });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  try {
    await page.goto(new URL('../dist/nekomu.html', import.meta.url).href);
    await page.click('#pause');
    await page.click('#editCats');
    await page.fill('#petName', 'キャンセル');
    await page.click('#sendOut');
    await page.keyboard.press('Escape');
    assert.equal(await page.innerText('#name'), 'こむぎ');
    assert.equal(await page.innerText('#number'), '5匹');
    await page.locator('#amount').press('Home');
    await page.click('#editCats');
    assert.ok(await page.isDisabled('#sendOut'));
    await page.selectOption('#candidate', '99');
    await page.click('#welcomePet');
    await page.fill('#petName', 'だいず');
    await page.click('[data-coat="3"]');
    await page.click('[data-temper="lively"]');
    await page.click('#moveEarlier');
    await page.click('#savePets');
    assert.equal(await page.innerText('#state'), '一時停止中');
    await page.reload();
    assert.equal(await page.innerText('#number'), '2匹');
    assert.equal(await page.innerText('#name'), 'だいず');
    await page.click('#editCats');
    for (const selector of ['[data-coat="3"]', '[data-temper="lively"]', '[data-cat="99"]'])
      assert.equal(await page.getAttribute(selector, 'aria-pressed'), 'true');
    await page.click('#cancelPets');
    await page.click('#next');
    assert.equal(await page.innerText('#name'), 'こむぎ');
    await page.evaluate(() => localStorage.setItem('nekomu.household.v1', '{'));
    await page.reload();
    assert.equal(await page.innerText('#number'), '5匹');
    await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
      get() { throw new Error('Storage disabled'); },
    }));
    await page.reload();
    await page.click('#editCats');
    await page.fill('#petName', 'こまち');
    await page.click('#savePets');
    assert.equal(await page.innerText('#name'), 'こまち');
    assert.match(await page.innerText('#toast'), /保存できない/);
    assert.deepEqual(errors, []);
    console.log('checkRosterUI passed.');
  } finally {
    await page.close();
  }
}
