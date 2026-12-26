// Play the standard release with real browser inputs. Only the RAF clock
// is controlled, including enough time on pause to catch a running timer.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';

const url = process.argv[2] || 'http://127.0.0.1:4189/';
const { version } = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const dir = `playtest-results/${version}-${new URL(url).hostname}/races`;
await mkdir(dir, { recursive: true });
const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom' });
const { trialTapes } = await vite.ssrLoadModule('/tests/support/race.ts');
const { trialKey, formatTime } = await vite.ssrLoadModule('/src/game/trialRecords.ts');
const { TRIALS } = await vite.ssrLoadModule('/src/game/trialCourses.ts');
await vite.close();
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true });
const errors = [];
const adventure = 'dandan_adventure_save_v5';

async function play(width, height, courses) {
  const touch = width < 1000;
  const p = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch, locale: 'zh-CN' });
  p.setDefaultTimeout(7000);
  p.on('pageerror', e => errors.push(`${width} ${e.message}`));
  p.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  const cdp = await p.context().newCDPSession(p);
  const shot = id => p.screenshot({ path: `${dir}/${width}-${id}.png`, animations: 'disabled' });
  const advance = ticks => p.evaluate(n => window.advanceRace(n), ticks);
  const read = key => p.evaluate(k => localStorage.getItem(k), key);
  const act = async selector => {
    const box = await p.locator(selector).boundingBox();
    assert.ok(box, `missing ${selector} at ${width}`);
    const x = box.x + box.width / 2, y = box.y + box.height / 2;
    if (touch) await p.touchscreen.tap(x, y);
    else await p.mouse.click(x, y);
  };
  const choose = action => act(`[data-action="${action}"]`);
  const keys = { right: 'd', jump: 'Space', down: 's', dash: 'Shift' };
  const held = new Set();
  const fingers = new Map();
  async function controls(target) {
    const want = new Set(target);
    for (const key of held) {
      if (want.has(key)) continue;
      if (touch) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [fingers.get(key)] });
        fingers.delete(key);
      } else await p.keyboard.up(keys[key]);
      held.delete(key);
    }
    for (const key of want) {
      if (held.has(key)) continue;
      if (touch) {
        const box = await p.locator(`#btn-touch-${key}`).boundingBox();
        assert.ok(box, `invisible ${key}`);
        fingers.set(key, { id: Object.keys(keys).indexOf(key) + 1, x: box.x + box.width/2, y: box.y + box.height/2 });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: Array.from(fingers.values()) });
      } else await p.keyboard.down(keys[key]);
      held.add(key);
    }
  }
  try {
    await p.addInitScript(() => {
      let frame = 0, id = 0;
      let requests = new Map();
      window.requestAnimationFrame = fn => { requests.set(++id, fn); return id; };
      window.cancelAnimationFrame = key => requests.delete(key);
      window.advanceRace = n => {
        for (let i = 0; i < n; i++) {
          const callbacks = requests; requests = new Map(); frame++;
          for (const fn of callbacks.values()) fn(1000 + frame * 1000 / 60);
        }
      };
    });
    await p.goto(url, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    assert.equal(await p.locator('.version').textContent(), `v${version}`);
    // Touch users start with real adventure data produced by a normal game.
    if (touch) {
      await choose('start'); await advance(3);
      await act('[data-story=skip]'); await advance(2);
      await act('#btn-mob-pause'); await advance(2);
      await choose('title'); await advance(2);
    }
    const original = await read(adventure);
    assert.equal(original === null, !touch);
    await choose('trials');
    await p.waitForTimeout(320);
    assert.equal(await p.locator('.race-card').count(), 6);
    await shot('select');
    for (const course of courses) {
      if (touch) await choose(`trial:${course}`);
      else await p.keyboard.press(String(course + 1));
      await advance(4);
      await p.waitForTimeout(220);
      await advance(10);
      await shot(`${course}-start`);
      if (course === courses[0]) {
        await controls(['right']); await advance(28); await controls([]);
        if (touch) await act('#btn-mob-retry');
        else await p.keyboard.press('r');
        await advance(20);
      }
      let at = 0;
      for (const c of trialTapes[course]) {
        const buttons = c === 's' ? [] : ['right'];
        if (c === 'j' || c === 'h') buttons.push('jump');
        if (c === 'd') buttons.push('dash');
        if (c === 'k') buttons.push('down');
        await controls(buttons);
        if (c === 'k') {
          await advance(1); await controls(['right']); await advance(7);
        } else await advance(8);
        if (at === 11 && course === courses[0]) {
          await controls([]);
          if (touch) await act('#btn-mob-pause');
          else await p.keyboard.press('Escape');
          await advance(121);
          assert.ok(await p.locator('[data-action=resume]').isVisible());
          await choose('resume');
        }
        if (at === Math.floor(trialTapes[course].length / 2)) await shot(`${course}-race`);
        at++;
      }
      await controls([]);
      await shot(`${course}-finish`);
      assert.match(await p.locator('.race-result').innerText(), /金牌/);
      assert.match(await p.locator('.race-stats').innerText(), /零失足/);
      const record = JSON.parse(await read(trialKey(course)));
      assert.equal(record.splits.length, TRIALS[course].bells.length);
      assert.equal(record.ticks, [338,459,475,555,673,760][course], 'observed keyboard/touch times must match the same input tape');
      assert.ok(record.ghost.length > 50);
      assert.equal(await read(adventure), original);
      console.log(`${width}×${height}, ${TRIALS[course].title} ${formatTime(record.ticks)}s, ${record.splits.length} bells`);
      if (course === courses[0]) {
        await choose(`trial:${course}`); await advance(2);
        await controls(['right']); await advance(68); await controls([]);
        await shot(`${course}-ghost`);
        if (touch) await act('#btn-mob-pause');
        else await p.keyboard.press('Escape');
        await advance(2);
      }
      await choose('trials');
      await p.waitForTimeout(220);
      assert.match(await p.locator(`[data-action="trial:${course}"]`).innerText(), /金牌/);
    }
    await p.reload({ waitUntil: 'networkidle' });
    await choose('trials');
    await p.waitForTimeout(300);
    for (const course of courses) {
      const saved = JSON.parse(await read(trialKey(course)));
      assert.ok((await p.locator(`[data-action="trial:${course}"]`).innerText()).includes(formatTime(saved.ticks)));
    }
    await shot('records');
    assert.equal(await read(adventure), original);
  } catch (err) {
    await shot('failure').catch(() => {});
    throw err;
  } finally { await p.close(); }
}
try {
  const outcomes = await Promise.allSettled([play(1280,720,[0,1,2,3,4,5]),play(844,390,[0,2]),play(390,844,[0,5])]);
  for (const result of outcomes) if (result.status === 'rejected') errors.push(String(result.reason.stack));
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
