import { COUNTER_WINDOW, JETT_LIFT_TIME, WORLD_VIEW_W, type GameState } from '../game/types';
import { CHIME_ROUTES } from '../game/windChimes';
import { drawPixelGlow, drawPixelLine, drawPixelText } from './pixelRenderer';
import { plate } from './hud';
import { drawTreasure } from './treasures';

type Ctx = CanvasRenderingContext2D;

/** The ribbon swings below the fixed hanging point. */
export function drawBell(ctx: Ctx, x: number, y: number, t: number) {
  drawPixelGlow(ctx, x, y, 21, 'honey', .73);
  ctx.save();
  ctx.translate(x, y - 10);
  ctx.rotate(Math.sin(3.3 * t) * .13);
  const ready = drawTreasure(ctx, 'bell', 0, 22, 22);
  ctx.restore();
  if (!ready) drawBrassBell(ctx, x, y, t);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + t * 1.8;
    const sx = x + Math.round(Math.cos(a) * 12);
    const sy = y + Math.round(Math.sin(a) * 8);
    ctx.fillStyle = '#fff49b'; ctx.fillRect(sx, sy - 2, 1, 5); ctx.fillRect(sx - 1, sy, 3, 1);
  }
}

function drawBrassBell(ctx: Ctx, x: number, y: number, t: number) {
  const flick = Math.round(Math.sin(4 * t) * 2);
  drawPixelLine(ctx, x, y + 3, x + flick, y + 10, '#822e30', 3);
  drawPixelLine(ctx, x, y + 3, x + flick, y + 9, '#ff6251', 2);
  ctx.fillStyle = '#482437';
  ctx.fillRect(x - 2, y - 10, 5, 5); ctx.fillRect(x - 5, y - 6, 11, 8);
  ctx.fillRect(x - 7, y, 15, 5); ctx.fillRect(x - 2, y + 4, 5, 3);
  ctx.fillStyle = '#70feed'; ctx.fillRect(x - 1, y - 9, 3, 3);
  ctx.fillStyle = '#c5672a'; ctx.fillRect(x - 4, y - 5, 9, 7);
  ctx.fillStyle = '#ffa634'; ctx.fillRect(x - 4, y - 4, 7, 6);
  ctx.fillStyle = '#ffda56'; ctx.fillRect(x - 3, y - 5, 5, 6);
  ctx.fillRect(x - 6, y + 1, 13, 2); ctx.fillRect(x - 1, y + 4, 3, 2);
  ctx.fillStyle = '#fffee2'; ctx.fillRect(x - 3, y - 4, 2, 4); ctx.fillRect(x - 5, y + 1, 6, 1);
}

export function drawDuoWorld(ctx: Ctx, s: GameState, cx: number, cy: number, reduced: boolean) {
  const { player: p, cat } = s;
  if (s.isHomestead) return;
  const t = reduced ? 0 : s.elapsedTime;
  if (!s.isBossRush && !s.trial) for (const bell of CHIME_ROUTES[s.level.biome].bells) {
    const x = bell.x - cx;
    if (x < -24 || x > WORLD_VIEW_W + 24 || s.saveData.chimes.includes(bell.id)) continue;
    drawBell(ctx, Math.round(x), Math.round(bell.y - cy + Math.sin(t * 3) * 2), t);
  }
  if (s.dialogueQueue.length) return;
  if (p.counterTimer > 0) {
    drawPixelGlow(ctx, p.x + 7 - cx, p.y + 9 - cy, 26, 'honey', .82);
    for (let i = 0; i < 7; i++) {
      const a = i * Math.PI * 2 / 7 + t * 6;
      ctx.fillStyle = i % 2 ? '#fffcd1' : '#ffc440';
      ctx.fillRect(Math.round(p.x + 6 - cx + Math.cos(a) * 17), Math.round(p.y + 8 - cy + Math.sin(a) * 14), 2, 2);
    }
  }
  if (!cat.teamMove) return;
  const { kind, target, time } = cat.teamMove;
  if (kind === 'strike') {
    drawPixelGlow(ctx, cat.x + 8 - cx, cat.y + 6 - cy, 23, 'honey', .94);
    return;
  }
  const f = time / JETT_LIFT_TIME;
  const x = Math.round(target.x + 8 - cx);
  const y = Math.round(target.y + 5 - cy);
  drawPixelGlow(ctx, x, y, 24, 'aqua', .74 * f);
  ctx.save();
  ctx.globalAlpha = Math.min(1, f * 2);
  for (let i = 0; i < 40; i++) {
    const a = i * Math.PI / 20;
    const lx = Math.round(x + Math.cos(a) * (28 - f * 22));
    const ly = Math.round(y + Math.sin(a) * (7 - f * 4));
    ctx.fillStyle = i % 8 < 4 ? '#caffed' : '#62ddff';
    ctx.fillRect(lx - 1, ly, 3, 1);
  }
  ctx.restore();
}

export function drawCounterHint(ctx: Ctx, s: GameState, touch: boolean) {
  if (s.player.counterTimer <= 0) return;
  const left = s.player.counterTimer / COUNTER_WINDOW;
  const x = s.bossTriggered ? 882 : 483, y = s.bossTriggered ? 22 : 153;
  plate(ctx, x, y, 314, 68, '#ffe799', '#173043f2');
  const action = s.player.guardedCounter ? '围巾格挡' : '完美闪避';
  drawPixelText(ctx, `${action}　${touch ? '按连击反击' : 'J 协同反击'}`, x+157, y+14, '#ffdf7c', 20, 'center', '');
  ctx.fillStyle = '#93ffec';
  ctx.fillRect(x+18, y+50, Math.ceil(278 * left), 4);
}
