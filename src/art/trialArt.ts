import { gatePosition, TRIALS } from '../game/trialCourses';
import { formatTime, sampleGhost } from '../game/trialRecords';
import { DASH_COOLDOWN, WORLD_VIEW_W, type GameState } from '../game/types';
import { drawActor } from './actors';
import { drawBell } from './duo';
import { plate } from './hud';
import { drawPixelGlow, drawPixelText } from './pixelRenderer';
import { drawTreasure } from './treasures';

type Ctx = CanvasRenderingContext2D;
const gold = '#ffdf81';
const mint = '#91ffdf';
const cream = '#fff9e1';

function goalFlags(ctx: Ctx, x: number, y: number, t: number) {
  for (const dir of [-1, 1]) {
    const xx = x + dir * 26;
    ctx.fillStyle = '#402a37'; ctx.fillRect(xx-1, y - 34, 3, 56);
    ctx.fillStyle = gold; ctx.fillRect(xx, y - 34, 1, 56);
    ctx.fillRect(xx - 2, y - 36, 5, 4);
    for (let i = 0; i < 15; i++) {
      ctx.fillStyle = i < 2 || i > 11 ? gold : i % 6 < 3 ? '#e13d4d' : '#ff7350';
      ctx.fillRect(xx + i * dir, y - 30 + Math.round(Math.sin(i * .4 + t * 5)), 1, 14 - Math.abs(i - 4) * .6);
    }
  }
}

export function drawTrialWorld(ctx: Ctx, s: GameState, cx: number, cy: number, reduced: boolean, showGhost: boolean) {
  const run = s.trial!;
  const t = reduced ? 0 : s.elapsedTime;
  const { bells } = TRIALS[run.course];
  const n = run.splits.length;
  for (let i = Math.max(n-1, 0); i < bells.length; i++) {
    const target = gatePosition(bells[i]);
    const x = target.x - cx, y = target.y - cy;
    if (x < -50) continue;
    if (x > WORLD_VIEW_W + 280) break;
    const prev = i ? gatePosition(bells[i-1]) : { x: 55, y: 202 };
    if (i >= n && i <= n + 1) {
      // A sparse string of fireflies describes the route without hiding a lift.
      const points = Math.floor((target.x - prev.x) / 12);
      for (let j = 2; j < points - 1; j++) {
        const u = j / points;
        const dx = Math.round(prev.x + (target.x - prev.x) * u - cx);
        const dy = Math.round(prev.y + (target.y - prev.y) * u - cy - Math.sin(Math.PI*u) * 22);
        const lit = Math.floor(t * 9) % points === j;
        ctx.fillStyle = '#38274472'; ctx.beginPath(); ctx.arc(dx+1,dy+1,1.85,0,Math.PI*2); ctx.fill();
        ctx.fillStyle = i === n ? lit ? cream : gold : '#fff7c583';
        ctx.fillRect(dx, dy, 2, 2);
        if (lit) {
          drawPixelGlow(ctx, dx, dy, 7, 'honey', .8);
          ctx.fillRect(dx-1, dy+.5, 4, 1); ctx.fillRect(dx+.5, dy-1, 1, 4);
        }
      }
    }
    if (i === bells.length - 1) goalFlags(ctx, x, y, t);
    if (i < n) {
      drawPixelGlow(ctx, x, y + 14, 12, 'aqua', .95);
      ctx.fillStyle = mint; ctx.fillRect(x - 5, y + 19, 10, 2);
      continue;
    }
    ctx.save();
    if (i !== n) ctx.globalAlpha = .6;
    const bob = Math.round(Math.sin(t * 3 + i) * 1.5);
    if (i === n) {
      ctx.beginPath(); ctx.arc(x, y, 19, 0, Math.PI * 2);
      ctx.fillStyle = '#11243a59'; ctx.fill();
      ctx.strokeStyle = '#52373fbd'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.strokeStyle = gold; ctx.lineWidth = 1.1; ctx.stroke();
      for (let j = 0; j < 4; j++) {
        const a = t * 1.25 + j * Math.PI / 2;
        const sx = Math.round(x + Math.cos(a) * 19), sy = Math.round(y + Math.sin(a) * 19);
        ctx.fillStyle = cream; ctx.fillRect(sx-2,sy,5,1); ctx.fillRect(sx,sy-2,1,5);
      }
    }
    drawBell(ctx, x, y + bob, t);
    ctx.restore();
  }
  if (!showGhost || !run.previous || !run.ticks) return;
  const point = sampleGhost(run.previous.ghost, run.ticks);
  if (!point) return;
  const [, x, feet, key] = point;
  if (x < cx - 30 || x > cx + WORLD_VIEW_W + 30 || Math.hypot(x - s.player.x - 7, feet - s.player.y - 18) < 14) return;
  ctx.save();
  ctx.globalAlpha = .42;
  const dash = Math.abs(key) === 13;
  drawPixelGlow(ctx, x-cx, feet-cy-10, 20, 'aqua', .65);
  drawActor(ctx, dash ? 'moves' : 'dandan', dash ? 4 : Math.abs(key)-1, x-cx, feet-cy, key < 0 ? -1 : 1, dash ? 18 : 22);
  ctx.restore();
}

export function drawTrialHud(ctx: Ctx, s: GameState, touch: boolean) {
  const p = s.player, run = s.trial!;
  const r = TRIALS[run.course];
  const n = run.splits.length;
  const target = gatePosition(r.bells[n]);
  const missed = p.x + 7 > target.x + 21;
  const top = 22;
  plate(ctx, 24, top, 312, 78);
  drawTreasure(ctx, 'bell', 59, 84, 47);
  drawPixelText(ctx, `${n} / ${r.bells.length}`, 94, 39, gold, 29, 'left', '');
  const w = 131 / r.bells.length;
  for (let j = 0; j < r.bells.length; j++) {
    ctx.fillStyle = j < n ? gold : j === n ? '#fffbe4' : '#485c6a';
    ctx.fillRect(184 + Math.round(j * w), 54, Math.floor(w)-2, 12);
  }
  plate(ctx, 495, top, 290, 78, '#fff5bf9e');
  drawPixelText(ctx, formatTime(run.ticks), 640, 31, cream, 39, 'center', '', 262);
  plate(ctx, 886, top, 286, 78);
  drawPixelText(ctx, run.previous ? '最佳' : '金牌', 909, 44, gold, 21, 'left', '');
  drawPixelText(ctx, formatTime(run.previous?.ticks ?? r.medals[0] * 60), 1149, 35, cream, 31, 'right', '', 176);
  if (!run.ticks) {
    plate(ctx, 289, 134, 702, 160, '#ffe398ce');
    drawPixelText(ctx, `0${run.course + 1}　${r.title}`, 640, 150, gold, 30, 'center', '');
    drawPixelText(ctx, r.hint, 640, 203, cream, 22, 'center', '', 640);
    drawPixelText(ctx, touch ? '移动后计时　·　跳跃两次接力　·　冲刺' : '移动后计时　·　空格接力　·　Shift 冲刺　·　R 重跑',
      640, 248, mint, 19, 'center', '', 634);
  } else if (missed || run.feedbackUntil > run.ticks) {
    const delta = run.previous && n ? run.splits[n-1] - run.previous.splits[n-1] : null;
    const rescue = run.feedback === 'rescue';
    const msg = missed ? `← 回头碰响第 ${n + 1} 枚` : rescue ? 'Jett 接住了你　+2 秒'
      : delta === null ? '接力和冲刺已恢复' : delta === 0 ? '和最佳同步' : `${delta < 0 ? '领先' : '落后'} ${formatTime(Math.abs(delta))} 秒`;
    plate(ctx, 474, 111, 332, 48, '#ffe39899');
    drawPixelText(ctx, msg, 640, 119, missed || rescue || (delta ?? 0) > 0 ? '#ffc182' : mint, 20, 'center', '');
  }
  const dy = target.y - s.cameraY, dx = target.x - s.cameraX;
  if (dx < 19 || dx > WORLD_VIEW_W - 19 || dy < 30 || dy > 226) {
    const bx = Math.max(56, Math.min(1224, dx * 3)), by = Math.max(145, Math.min(614, dy * 3));
    plate(ctx, bx-39, by-23, 78, 46);
    drawTreasure(ctx, 'bell', bx - 13, by + 14, 30);
    drawPixelText(ctx, dx < 19 ? '←' : dx > WORLD_VIEW_W - 19 ? '→' : dy < 30 ? '↑' : '↓', bx+15, by-20, gold, 26, 'center', '');
  }
  const anchor = touch ? 110 : 637;
  plate(ctx, 24, anchor, 250, 52);
  drawPixelText(ctx, '接力', 44, anchor+10, p.canJettJump ? mint : '#909ea9', 20, 'left', '');
  drawPixelText(ctx, '冲刺', 159, anchor+10, (p.onGround || p.canAirDash) && p.dashCooldown <= 0 ? mint : '#909ea9', 20, 'left', '');
  ctx.fillStyle = p.canJettJump ? mint : '#516576'; ctx.fillRect(99, anchor+20, 24, 11);
  ctx.fillStyle = '#516576'; ctx.fillRect(215, anchor+20, 36, 11);
  ctx.fillStyle = mint; ctx.fillRect(215, anchor+20, (p.canAirDash || p.onGround) ? 36 * (1 - p.dashCooldown / DASH_COOLDOWN) : 0, 11);
}
