import { chromium } from 'playwright-core';
import { mkdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const url = process.argv[2] || 'http://127.0.0.1:4189/';
const { version } = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const output = `playtest-results/${version}-${new URL(url).hostname}`;
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true });
const errors = [];

async function play(width, height, touch) {
  const p = await browser.newPage({ viewport: { width, height }, isMobile: touch, hasTouch: touch, locale: 'zh-CN' });
  p.setDefaultTimeout(10000);
  const snap = label => p.screenshot({ animations: 'disabled', path: `${output}/${width}-${label}.png` });
  p.on('pageerror', err => errors.push(err.message));
  const cdp = await p.context().newCDPSession(p);
  const touchPoints = new Map();
  const keys = { right: 'd', jump: 'Space', attack: 'j', dash: 'Shift' };
  const down = async (key) => {
    if (!touch) return p.keyboard.down(keys[key]);
    const box = await p.locator(`#btn-touch-${key}`).boundingBox();
    assert.ok(box);
    touchPoints.set(key, { id: Object.keys(keys).indexOf(key) + 1, x: box.x + box.width / 2, y: box.y + box.height / 2 });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: Array.from(touchPoints.values()) });
  };
  const up = async (key) => {
    if (!touch) return p.keyboard.up(keys[key]);
    const released = touchPoints.get(key);
    touchPoints.delete(key);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [released] });
  };
  const action = async selector => touch ? p.locator(selector).tap() : p.locator(selector).click();
  const time = (ms) => p.clock.runFor(ms);
  try {
    await p.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
    await p.goto(url);
    await p.locator('[data-action=start]').waitFor();
    await p.evaluate(() => document.fonts.ready);
    await action('[data-action=start]');
    await p.locator('.talk-panel').waitFor();
    await p.waitForTimeout(950);
    await snap('spoken');
    assert.equal(await p.locator('#rotate-hint').isVisible(), false);
    if (touch) await action('[data-story=skip]');
    else await p.keyboard.press('Escape');
    await p.locator('.talk-panel').waitFor({ state: 'hidden' });
    await p.clock.pauseAt(new Date('2026-01-01T00:02:00Z'));
    // Control only browser time and physical inputs. No game state injection.
    await down('right');
    await time(560);
    await down('jump');
    await time(350);
    await up('jump');
    await time(24);
    await down('jump');
    await time(96);
    await snap('lift');
    await time(153);
    await up('right');
    await up('jump');
    await time(220);
    await snap('bell');
    const found = await p.evaluate(() => JSON.parse(localStorage.getItem('dandan_adventure_save_v5')).chimes);
    assert.deepEqual(found, [0]);
    await p.clock.resume();
    if (touch) await action('#btn-mob-journal');
    else await p.keyboard.press('Tab');
    await p.locator('.log-entry').waitFor();
    assert.match(await p.locator('.log-entry').innerText(), /还差 2 枚/);
    await action('[data-story="tab:1"]');
    await snap('equipment');
    await action('[data-story="tab:2"]');
    await snap('blessings');
    await action('[data-story="tab:0"]');
    await action('[data-story="page:5"]');
    await snap('ruins-journal');
    await action('[data-story="close"]');
    await p.locator('.log-book').waitFor({ state: 'hidden' });
    await p.reload();
    await action('[data-action=chapters]');
    assert.match(await p.locator('[data-action="level:0"] .chapter-bells').innerText(), /1\/3/);
    console.log(`OK ${width}×${height} jump, Jett assist, chime, journal, reload`);
  } catch (e) {
    await snap('duo-failure').catch(() => {});
    throw e;
  } finally { await p.close(); }
}

try {
  const all = await Promise.allSettled([play(1440, 900, false), play(844, 390, true), play(390, 844, true)]);
  for (const r of all) if (r.status === 'rejected') errors.push(String(r.reason.stack));
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
