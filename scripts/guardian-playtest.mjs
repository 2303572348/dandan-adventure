// From an empty profile, fight all six guardians with ordinary keyboard events
// and the first with multi-touch. No game state, save or test hooks are injected.
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { useReplayClock } from './replay-clock.mjs';

const url = process.argv[2] || 'http://127.0.0.1:4189/';
const seed = Number(process.argv[3] || 1);
const { version } = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const out = `playtest-results/${version}-${new URL(url).hostname}/arena-${seed}`;
await mkdir(out, { recursive: true });
const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom' });
const { campaign } = await vite.ssrLoadModule('/tests/support/campaign.ts');
await vite.close();
const run = campaign(seed, true);
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true });
const errors = [];
const control = { KeyA: 'left', KeyD: 'right', KeyJ: 'attack', KeyK: 'jump', KeyF: 'interact', KeyL: 'dash', KeyS: 'down', KeyR: 'ult' };

async function fight(width, height) {
  const touch = width < 1000;
  const p = await browser.newPage({ viewport: { width, height }, isMobile: touch, hasTouch: touch, locale: 'zh-CN' });
  p.setDefaultTimeout(7500);
  p.on('pageerror', e => errors.push(e.message));
  p.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('dandan_adventure_save_v5')));
  const shot = name => p.screenshot({ path: `${out}/${width}-${name}.png`, animations: 'disabled' });
  const cdp = await p.context().newCDPSession(p);
  const fingers = new Map();
  const point = async sel => {
    const box = await p.locator(sel).boundingBox();
    assert.ok(box, `Hidden ${sel}`);
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const pick = async id => {
    const sel = `[data-action="${id}"]`;
    await p.locator(sel).evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const { x, y } = await point(sel);
    await (touch ? p.touchscreen.tap(x, y) : p.mouse.click(x, y));
  };
  const down = async code => {
    if (!touch) return p.keyboard.down(code);
    fingers.set(code, { ...await point(`#btn-touch-${control[code]}`), id: Object.keys(control).indexOf(code) + 1 });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [...fingers.values()] });
  };
  const up = async code => {
    if (!touch) return p.keyboard.up(code);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [fingers.get(code)] });
    fingers.delete(code);
  };
  let at = -1;
  const advance = async stop => {
    if (stop > at) at = await p.evaluate(t => window.advanceForQA(t), stop);
  };
  try {
    await useReplayClock(p, seed);
    await p.goto(url, { waitUntil: 'networkidle' });
    assert.equal(await save(), null);
    assert.equal(await p.locator('.version').textContent(), `v${version}`);
    await pick('arena');
    await p.waitForTimeout(320);
    await pick('rush');
    assert.equal(await p.locator('#game-menu').isVisible(), false);
    await advance(6);
    await p.waitForTimeout(270);
    if (touch) assert.match(await p.locator('#btn-touch-interact').textContent(), /格挡/);
    const extraShots = run.tape.filter(c => c.scene?.endsWith('danger')).map(c => c.frame + 15);
    const events = new Map(run.tape.map(c => [c.frame, c]));
    const times = [...new Set([...events.keys(), ...extraShots])].sort((a,b) => a-b);
    for (const t of times) {
      await advance(t - 1);
      const c = events.get(t);
      if (c) {
        for (const code of c.up) await up(code);
        for (const code of c.down) await down(code);
        for (const code of c.tap) { await down(code); await up(code); }
      }
      const scene = c?.scene || (extraShots.includes(t) ? 'projectiles' : null);
      if (!scene) continue;
      await advance(t);
      if (touch && scene.endsWith('parry')) {
        assert.equal(await p.locator('#btn-touch-interact.cooling').count(), 1);
      }
      if (!process.env.QUICK_QA || /parry|victory|blessing/.test(scene)) await shot(`${String(t).padStart(4,'0')}-${scene}`);
      if (touch && scene === 'wave1-blessing') {
        assert.equal(await p.locator('#touch-gamepad').isVisible(), false);
        console.log(`OK ${width}×${height} touch, scarf, Jett and first draft`);
        return;
      }
    }
    assert.equal(touch, false);
    const record = await save();
    assert.equal(record.stats.bossRushBestTime, run.save.stats.bossRushBestTime);
    assert.equal(record.stats.bossesDefeated, run.save.stats.bossesDefeated);
    assert.equal(record.xiaoJingRescued, false);
    assert.deepEqual(record.clues, []);
    assert.equal(record.coins, run.save.coins);
    await p.reload({ waitUntil: 'networkidle' });
    await pick('arena');
    assert.ok((await p.locator('[data-action=rush]').innerText()).includes(record.stats.bossRushBestTime.toFixed(1)));
    console.log(`OK v${version} six battles, ${record.stats.bossRushBestTime}s, ${run.parries} scarf catches, ${run.counters} counters, ${run.deaths} retries.`);
  } catch (err) {
    console.error(`Failed ${width} at frame ${at}`, (await save())?.stats);
    await shot('failure').catch(() => {});
    throw err;
  } finally {
    await p.close();
  }
}
try {
  const results = await Promise.allSettled([fight(1280,720), fight(844,390), fight(390,844)]);
  for (const r of results) if (r.status === 'rejected') errors.push(r.reason.stack);
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
