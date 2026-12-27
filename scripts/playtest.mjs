// Uses only public controls and storage in isolated browser profiles.
import { chromium } from 'playwright-core';
import { mkdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const url = process.argv[2] || 'http://127.0.0.1:4189/';
const { version } = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const output = `playtest-results/${version}-${new URL(url).hostname}`;
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true });
const errors = [];
const key = 'dandan_adventure_save_v5';

async function run(width, height, touch) {
  const page = await browser.newPage({
    viewport: { width, height }, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1, locale: 'zh-CN',
  });
  page.on('pageerror', e => errors.push(`${width}: ${e.message}`));
  page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  page.setDefaultTimeout(15000);
  const act = async (action) => {
    const locator = page.locator(`[data-action="${action}"]`);
    await (touch ? locator.tap() : locator.click());
  };
  const snap = async (id) => {
    await page.waitForTimeout(230);
    await page.screenshot({ path: `${output}/${width}-${id}.png` });
  };
  const readSave = () => page.evaluate(k => localStorage.getItem(k), key);
  const playing = () => page.locator(touch ? '#btn-mob-pause' : '#pause-toggle').waitFor({ state: 'visible' });
  const pause = async () => {
    if (touch) await page.locator('#btn-mob-pause').tap();
    else await page.keyboard.press('Escape');
    await page.locator('[data-action="resume"]').waitFor();
  };
  try {
    await page.goto(url);
    await page.locator('.version').waitFor();
    assert.equal(await page.locator('.version').textContent(), `v${version}`);
    await page.evaluate(() => document.fonts.ready);
    await snap('title');
    await act('chapters');
    assert.equal(await page.locator('.chapter').count(), 6);
    await snap('chapters');
    await act('back');
    await act('settings');
    await act('pref:quickText');
    await act('pref:muted');
    await snap('settings');
    await act('back');
    await act('start');
    await snap('intro');
    for (let i = 0; i < 2; i++) {
      if (touch) await page.locator('canvas').tap();
      else await page.keyboard.press('Space');
      await page.waitForTimeout(130);
    }
    await playing();
    await snap('farm');
    if (touch) {
      const cdp = await page.context().newCDPSession(page);
      const points = await Promise.all(['right', 'attack', 'jump'].map(async (name, id) => {
        const { x, y, width: w, height: h } = await page.locator(`#btn-touch-${name}`).boundingBox();
        return { x: x + w / 2, y: y + h / 2, id: id + 1 };
      }));
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points });
      await page.locator('#btn-touch-right.pressed').waitFor();
      await page.locator('#btn-touch-attack.pressed').waitFor();
      await snap('multitouch');
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.locator('#touch-gamepad .pressed').first().waitFor({ state: 'hidden' });
    } else {
      await page.keyboard.down('d');
      await page.keyboard.down('j');
      await page.waitForTimeout(1350);
      await page.keyboard.press('Shift');
      await snap('dash');
      await page.keyboard.up('j');
      await page.keyboard.up('d');
      await page.keyboard.press('Tab');
      await snap('journal');
      await page.keyboard.press('Escape');
      await playing();
    }
    await pause();
    await snap('paused');
    await act('resume');
    await playing();
    await pause();
    await act('title');
    const record = JSON.parse(await readSave());
    assert.ok(record && record.version >= 5);
    // Check compatibility with a saved campfire from the original farm map.
    record.campfireCheckpoint = { levelIndex: 0, tileX: 80, tileY: 15 };
    await page.evaluate(([k, value]) => localStorage.setItem(k, value), [key, JSON.stringify(record)]);
    await page.reload();
    await page.locator('[data-action="start"]').waitFor();
    assert.match(await page.locator('[data-action="start"]').textContent(), /篝火/);
    assert.match(await page.locator('[data-action="mute"]').getAttribute('aria-label'), /开启/);
    await act('start');
    await playing();
    await snap('resumed');
    await pause();
    await act('title');
    const original = await readSave();
    await act('arena');
    await snap('arena');
    await act(`practice:${touch ? width > height ? 1 : 4 : 0}`);
    await playing();
    await page.waitForTimeout(1550);
    await snap('practice');
    await pause();
    await act('title');
    assert.equal(await readSave(), original, 'Practice changed adventure save');
    await act('arena');
    await act('rush');
    await playing();
    await snap('rush');
    await pause();
    await act('title');
    assert.deepEqual(JSON.parse(await readSave()).campfireCheckpoint, record.campfireCheckpoint);
    await page.reload();
    await page.locator('[data-action="start"]').waitFor();
    assert.match(await page.locator('[data-action="start"]').textContent(), /篝火/);
    await act('start');
    await playing();
    await snap('after-rush');
    console.log(`OK ${width}×${height}, ${touch ? 'touch' : 'keyboard'}, v${version}`);
  } catch (e) {
    await snap('failure').catch(() => {});
    throw e;
  } finally { await page.close(); }
}

try {
  const results = await Promise.allSettled([run(1440, 900, false), run(844, 390, true), run(390, 844, true)]);
  for (const r of results) if (r.status === 'rejected') errors.push(String(r.reason.stack));
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
