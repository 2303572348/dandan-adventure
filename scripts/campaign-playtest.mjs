// Replay an input-only campaign on the regular game URL. No test endpoints,
// gameplay overrides or preloaded adventure saves. Time and random drops are
// repeatable. Every key reaches the browser through its normal input system.
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';

const url = process.argv[2] || 'http://127.0.0.1:4189/';
const seed = Number(process.argv[3] || 318);
const { version } = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const out = `playtest-results/${version}-${new URL(url).hostname}/journey-${seed}`;
await mkdir(out, { recursive: true });
const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom' });
const { campaign } = await vite.ssrLoadModule('/tests/support/campaign.ts');
await vite.close();
const { tape, frame, save, deaths } = campaign(seed);
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, locale: 'zh-CN' });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
const readSave = () => page.evaluate(() => JSON.parse(localStorage.getItem('dandan_adventure_save_v5')));
const shot = name => page.screenshot({ path: `${out}/${name}.png`, animations: 'disabled', timeout: 12000 });
let at = -1;
try {
  await page.addInitScript(runSeed => {
    let id = 0, frame = -1;
    let callbacks = new Map();
    window.requestAnimationFrame = callback => { callbacks.set(++id, callback); return id; };
    window.cancelAnimationFrame = token => callbacks.delete(token);
    window.advanceForQA = end => {
      while (frame < end) {
        frame++;
        // Reset visual randomness too. Particle counts or screen shake in a
        // preceding frame cannot feed back into the next gameplay roll.
        let n = Math.imul(runSeed + 1, 1103515245) ^ Math.imul(frame, 2654435761);
        Math.random = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
        const batch = callbacks;
        callbacks = new Map();
        for (const callback of batch.values()) callback(1000 + frame * (1000 / 60));
      }
      return frame;
    };
  }, seed);
  await page.goto(url, { waitUntil: 'networkidle' });
  assert.equal(await readSave(), null);
  const shown = await page.evaluate(() => document.querySelector('.version')?.textContent);
  assert.equal(shown, `v${version}`);
  await page.keyboard.press('Enter');
  assert.ok(await page.evaluate(() => document.getElementById('game-menu').hidden));
  const advance = async stop => {
    if (at < stop) at = await page.evaluate(stop => window.advanceForQA(stop), stop);
  };
  const stills = new Map();
  for (const c of tape) {
    if (!c.scene) continue;
    const delay = c.scene.endsWith('-arrival') ? 23 : 0;
    stills.set(c.frame + delay, c.scene);
  }
  const changes = new Map(tape.map(c => [c.frame, c]));
  const ticks = [...new Set([...changes.keys(), ...stills.keys()])].sort((a, b) => a - b);
  for (const t of ticks) {
    await advance(t - 1);
    const c = changes.get(t);
    if (c) {
      for (const code of c.up) await page.keyboard.up(code);
      for (const code of c.down) await page.keyboard.down(code);
      for (const code of c.tap) await page.keyboard.press(code);
    }
    if (stills.has(t)) {
      await advance(t);
      const scene = stills.get(t);
      if (scene.endsWith('-clue') || scene.endsWith('-home')) {
        const record = await readSave();
        console.log(`${scene}, frame ${t}, ${record?.clues.length} clues, ${record?.stats.bossesDefeated} guardians`);
        assert.equal(record?.clues.length, ['farm','dock','forest','mine','volcano','ruins'].indexOf(scene.split('-')[0]) + 1 + (scene === 'farm-home' ? 5 : 0));
      }
      if (!process.env.QUICK_QA || scene.endsWith('-victory') || scene.endsWith('-home')) {
        await shot(`${String(t).padStart(5, '0')}-${scene}`);
      }
    }
  }
  await advance(frame);
  const saved = await readSave();
  assert.deepEqual(saved.clues, save.clues);
  assert.equal(saved.stats.bossesDefeated, 6);
  assert.equal(saved.xiaoJingRescued, true);
  assert.equal(saved.campfireCheckpoint, undefined);
  assert.deepEqual(saved.chimes, save.chimes);
  assert.equal(saved.coins, save.coins);
  assert.match(await page.evaluate(() => document.querySelector('.words')?.textContent), /汤好啦/);
  await advance(frame + 120);
  await shot('soup');
  assert.deepEqual(errors, []);
  console.log(`OK v${version}, six chapters, all three phases, homecoming in ${frame + 1} ticks, ${deaths} retries.`);
} catch (err) {
  console.error('Browser at frame', at, 'page errors', errors);
  await shot('failure').catch(() => {});
  throw err;
} finally {
  await browser.close();
}
