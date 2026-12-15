import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
});

try {
  const page = await browser.newPage({ offline: true, viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.setDefaultTimeout(15000);
  await page.goto(new URL('../dist/nekomu.html', import.meta.url).href);
  await page.locator('#loading').waitFor({ state: 'detached' });
  assert.equal(await page.innerText('#number'), '20匹');
  await page.click('#pause');
  await page.click('#demo');
  assert.equal(await page.innerText('#demoRate'), '0.25×');

  async function seek(index) {
    await page.locator('#scrub').evaluate((el, frame) => {
      el.value = frame;
      el.dispatchEvent(new Event('input'));
    }, index);
    await page.waitForFunction((frame) => {
      const seconds = parseFloat(document.querySelector('#demoTime').textContent);
      return Math.abs(seconds - frame / 120) < 0.006;
    }, index);
  }

  // Replay samples from the same simulation at 120 Hz, including the
  // interval where the hind toes are planted after the forepaws lift.
  for (const [frame, phase] of [
    [30, '前足を浮かせる'],
    [45, '後ろ足で蹴る'],
    [72, '前足を伸ばす'],
    [108, '前足で着地'],
    [121, '後ろ足が着く'],
  ]) {
    await seek(frame);
    assert.equal(await page.innerText('#demoPhase'), phase);
  }
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => document.querySelector('#scrub').value === '122');
  for (const kind of ['down', 'hop']) {
    await page.click('[data-pass="' + kind + '"]');
    await seek(65);
    assert.equal(await page.innerText('#demoPhase'), '前足を伸ばす');
  }
  await page.click('#passTab');
  await page.click('[data-pass="cross"]');
  assert.equal(await page.innerText('#demoPhase'), 'すれ違い');
  await page.keyboard.press('Escape');
  assert.equal(await page.innerText('#state'), '一時停止中');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('#amount').press('Home');
  assert.equal(await page.innerText('#number'), '1匹');
  assert.ok(await page.isDisabled('#spar'));
  await page.click('#demo');
  await seek(72);
  await page.click('#leaveReview');
  assert.equal(await page.innerText('#number'), '1匹');
  await page.waitForFunction(() => document.querySelector('#state').textContent === '一時停止中');
  const waitForState = (text) =>
    page.waitForFunction((expected) => document.querySelector('#state').textContent === expected, text, {
      timeout: 30000,
    });
  await page.keyboard.press('b');
  await waitForState('縁をまたいでいます');
  await waitForState('ベッドでひと休み');
  await page.keyboard.press('b');
  await waitForState('縁をまたいでいます');
  await page.click('#punch');
  await waitForState('ちょん…');
  await waitForState('様子を見ています');
  await waitForState('上からぽんぽん');
  await waitForState('横からちょいちょい');
  assert.deepEqual(errors, []);
  console.log('Offline browser checks passed.');
} finally {
  await browser.close();
}
