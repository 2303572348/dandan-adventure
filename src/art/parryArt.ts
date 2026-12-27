import { GUARD_TIME } from '../game/guardians';
import { COUNTER_WINDOW, type EnemyState, type PlayerState, type Projectile } from '../game/types';
import { drawPixelGlow } from './pixelRenderer';
import { drawCut, type Cut } from './sheets';

type Ctx = CanvasRenderingContext2D;
const frames = [
  [59,122,274,190,224], [424,109,313,203,560], [795,73,317,241,933], [1169,109,285,205,1341],
  [76,443,244,168,202], [488,434,191,180,584], [854,426,207,191,958], [1258,409,155,233,1336],
  [128,714,174,233,213], [457,780,238,126,628], [822,780,248,124,1002], [1207,773,246,126,1365],
] as const satisfies readonly Cut[];

export function scarfPose(p: PlayerState): number {
  if (p.guardTimer > 0) return p.guardTimer >= GUARD_TIME - .045 ? 0 : 1;
  if (p.guardedCounter && p.counterTimer >= COUNTER_WINDOW - .04) return 2;
  if (p.guardedCounter && p.counterTimer >= COUNTER_WINDOW - .15 && p.attackTimer <= 0) return 3;
  return -1;
}

export function drawScarf(ctx: Ctx, p: PlayerState, x: number, y: number) {
  const index = scarfPose(p);
  if (index < 0) return false;
  const cut = frames[index];
  const cx = x + p.w/2, feet = y + p.h;
  if (index < 3) {
    ctx.save();
    ctx.translate(cx, feet-10);
    ctx.scale(p.facing, 1);
    drawPixelGlow(ctx, 11, 0, 21, 'honey', .8);
    ctx.beginPath(); ctx.arc(0, 0, 18, -1.4, 1.14);
    ctx.strokeStyle = '#a93437'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.strokeStyle = '#ffec97'; ctx.lineWidth = 1.25; ctx.stroke();
    ctx.restore();
  }
  return drawCut(ctx,'parry',cut,cx,feet,p.facing,cut[3]*.107,cut[4]);
}

function star(ctx: Ctx, x: number, y: number, radius: number) {
  ctx.beginPath();
  for (let v = 0; v < 8; v++) {
    const angle = v * Math.PI / 4;
    const r = v % 2 ? radius * .44 : radius;
    const dx = x + Math.cos(angle) * r, dy = y + Math.sin(angle) * r;
    if (v) ctx.lineTo(dx,dy); else ctx.moveTo(dx,dy);
  }
  ctx.closePath();
  ctx.strokeStyle = '#233b66'; ctx.lineWidth = 1.9; ctx.stroke();
  ctx.fillStyle = '#9afaff'; ctx.fill();
  ctx.fillStyle = '#fffcde'; ctx.fillRect(x-1,y-1,2,2);
}

export function drawWard(ctx: Ctx, e: EnemyState, sx: number, sy: number, time: number) {
  if (!e.ward) return;
  const x = sx + e.w/2, y = sy + e.h/2 - 2;
  const r = Math.max(e.w, e.h) * .7 + 2;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#67e2ff14'; ctx.fill();
  ctx.strokeStyle = '#ccfaff73'; ctx.lineWidth = .65; ctx.stroke();
  for (let i = 0; i < e.ward; i++) {
    const a = time * 1.28 + i * Math.PI - 1.35;
    ctx.beginPath(); ctx.arc(x, y, r, a - 1.5, a);
    ctx.strokeStyle = '#59c8fc9e'; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.strokeStyle = '#e4fffc'; ctx.lineWidth = .68; ctx.stroke();
    const xx = x + Math.cos(a) * r, yy = y + Math.sin(a) * r;
    drawPixelGlow(ctx, xx, yy, 10, 'aqua', .54);
    star(ctx,xx,yy,5);
  }
  ctx.restore();
}

export function drawMissile(ctx: Ctx, p: Projectile, x: number, y: number, t: number) {
  const r = p.radius;
  let index: number, rotation = 0;
  let h = 2*r + 1;
  switch (p.kind) {
    case 'sea_wave': index = 4; break;
    case 'spore_current': index = p.color === '#71dcae' ? 5 : 6; rotation = t * 3; break;
    case 'spore': index = 6; rotation = t * 5; break;
    case 'stalactite': index = 7; h = 2.6*r; break;
    case 'magma_ball': index = 8; h = 2.5*r; break;
    case 'boss_star': case 'star':
      index = p.deflected || p.kind === 'star' ? 11 : p.color === '#ffd859' ? 9 : 10;
      rotation = Math.atan2(p.vy, p.vx);
      break;
    default: return false;
  }
  if (p.deflected) drawPixelGlow(ctx,x,y,2.7*r,'honey',.84);
  const cut = frames[index];
  ctx.save();
  ctx.translate(x,y);
  if (rotation) ctx.rotate(rotation);
  const drawn = drawCut(ctx,'parry',cut,0,h/2 - (index === 8 ? r*.32 : 0),index === 4 && p.vx < 0 ? -1 : 1,h,cut[4]);
  if (drawn && p.deflected) {
    ctx.strokeStyle = '#ffe27b'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0,0,r+2,0,Math.PI*2); ctx.stroke();
  }
  ctx.restore();
  return drawn;
}
