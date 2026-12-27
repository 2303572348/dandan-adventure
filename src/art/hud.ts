import { getActiveWeapon, isBossKind } from '../game/combat';
import { hasBlessing } from '../game/blessings';
import { getWeaponDisplayName } from '../game/saveSystem';
import { chimeCount } from '../game/windChimes';
import { GUARD_COOLDOWN, wardFloor } from '../game/guardians';
import { guardianCue } from '../game/guardianCue';
import { DASH_COOLDOWN, TILE_SIZE, WORLD_VIEW_W, type GameState } from '../game/types';
import { drawPixelText } from './pixelRenderer';
import { drawActor } from './actors';
import { drawHeart, drawTreasure } from './treasures';
import type { SpriteAtlas } from './sprites';

const ivory = '#fff7dc';
const gold = '#ffdc7a';
const mint = '#76f3df';
const ink = '#081d30e8';

type Ctx = CanvasRenderingContext2D;

/** One filled path prevents darker seams between the stepped corners. */
export function plate(ctx: Ctx, x: number, y: number, w: number, h: number, edge = '#ffedbd80', fill = ink) {
  const r = Math.min(8, Math.floor(h / 4));
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.lineTo(x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.lineTo(x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.lineTo(x, y + h - r); ctx.lineTo(x, y + r);
  ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = edge; ctx.lineWidth = 1.5; ctx.stroke();
}

function gauge(ctx: Ctx, x: number, y: number, width: number, h: number, ratio: number, color: string) {
  const w = Math.round(width * Math.max(0, Math.min(1, ratio)));
  ctx.fillStyle = '#030e20'; ctx.fillRect(x - 1, y - 1, width + 2, h + 2);
  ctx.fillStyle = '#46566b'; ctx.fillRect(x, y, width, h);
  ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#fff9da99'; ctx.fillRect(x, y, w, 2);
  if (w >= 3) ctx.fillRect(x + w - 3, y, 3, h);
}

function inventory(ctx: Ctx, atlas: SpriteAtlas, s: GameState, touch: boolean) {
  const p = s.player;
  const weapon = getActiveWeapon(p);
  const level = p.weaponLevels[weapon];
  const secondary = p.weapons[1 - p.activeSlot];
  const w = secondary ? 259 : 218;
  const y = touch ? 116 : 646;
  plate(ctx, 26, y, w, 50);
  ctx.drawImage(atlas.weapons[weapon].normal, 36, y + 8, 34, 34);
  drawPixelText(ctx, getWeaponDisplayName(weapon, level), 79, y + 6, ivory, 15, 'left', '', 90);
  drawPixelText(ctx, '★'.repeat(level), 79, y + 26, gold, 13, 'left', '');
  if (secondary) {
    ctx.drawImage(atlas.weapons[secondary].normal, 171, y + 10, 30, 30);
    if (!touch) drawPixelText(ctx, 'Q', 192, y + 28, ivory, 11);
  }
  ctx.fillStyle = '#e8e4c04a'; ctx.fillRect(w - 50, y + 8, 1, 34);
  if (!drawTreasure(ctx, 'red', w - 27, y + 38, 25)) ctx.drawImage(atlas.mushrooms.red.normal, w - 40, y + 12, 27, 27);
  drawPixelText(ctx, `×${p.pouch.length}`, w - 9, y + 13, ivory, 17, 'left', '');
  let x = 36 + w;
  if (p.hasTotem) {
    plate(ctx, x, y, 50, 50, gold);
    if (!drawTreasure(ctx, 'totem', x + 25, y + 42, 34)) ctx.drawImage(atlas.totem.normal, x + 9, y + 8, 32, 34);
    x += 60;
  }
  for (const [time, name, color] of [[p.speedBuffTimer, '疾风', mint], [p.attackSpeedBuffTimer, '狂攻', gold]] as const) {
    if (time <= 0) continue;
    plate(ctx, x, y + 6, 96, 38, color);
    drawPixelText(ctx, `${name} ${Math.ceil(time)}s`, x + 48, y + 14, color, 15, 'center', ''); x += 106;
  }
}

export function drawVitals(ctx: Ctx, atlas: SpriteAtlas, state: GameState, touch: boolean) {
  const p = state.player;
  const ready = p.bondEnergy >= 100;
  const danger = p.hp <= 3;
  plate(ctx, 26, 22, 295, 82, danger ? '#ff8a85' : '#ffe7a6a6', danger ? '#391d2eee' : ink);
  ctx.fillStyle = '#ffe9a6';
  ctx.beginPath(); ctx.arc(68, 63, 31, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#234159';
  ctx.beginPath(); ctx.arc(68, 63, 28, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.clip();
  if (!drawActor(ctx, 'dandan', 0, 67, 99, 1, 60)) ctx.drawImage(atlas.dandan.idle[0].normal, 43, 40, 60, 50);
  ctx.restore();
  if (!p.onGround && !state.isHomestead && p.canJettJump) {
    ctx.fillStyle = mint;
    ctx.fillRect(84, 81, 10, 7);
    ctx.fillRect(80, 76, 4, 5); ctx.fillRect(87, 72, 4, 6); ctx.fillRect(94, 76, 4, 5);
  }
  const n = Math.ceil(p.maxHp / 2);
  const spacing = Math.min(32, Math.floor(186 / n));
  for (let i = 0; i < n; i++) {
    const hp = p.hp - i * 2;
    const heart = hp >= 2 ? atlas.ui.heartFull : hp > 0 ? atlas.ui.heartHalf : atlas.ui.heartEmpty;
    if (!drawHeart(ctx, 111 + i * spacing, 35, hp)) ctx.drawImage(heart.normal, 111 + i * spacing, 35, 26, 24);
  }
  const dash = p.onGround || p.canAirDash ? 1 - p.dashCooldown / (DASH_COOLDOWN * (hasBlessing(state, 'swift_breeze') ? .7 : 1)) : 0;
  drawPixelText(ctx, ready ? (touch ? '奥义' : '奥义 R') : '羁绊', 111, 68, ready ? gold : ivory, 15, 'left', '');
  gauge(ctx, 163, 74, 134, 8, p.bondEnergy / 100, ready ? gold : mint);
  gauge(ctx, 112, 60, 185, 3, dash, '#87cbff');
  if (!state.practice) {
    plate(ctx, 332, 22, 102, 40);
    if (!drawTreasure(ctx, 'coin', 355, 54, 23)) ctx.drawImage(atlas.ui.coin.normal, 344, 31, 21, 22);
    drawPixelText(ctx, `${p.coins}`, 419, 30, gold, 18, 'right', '', 49);
  }
  if (!state.isHomestead) inventory(ctx, atlas, state, touch);
  const boss = state.bossTriggered ? state.enemies.find(e => e.alive && isBossKind(e.kind)) : undefined;
  if (boss) {
    const name = boss.kind === 'boss_slime' ? ['绿冠史莱姆王','紫晶荆棘王','浮空星冠领主'][boss.phase - 1]
      : state.level.bossTitle?.split(' · ').pop() ?? '守护者';
    plate(ctx, 460, 22, 378, 63, '#ffbca1aa', '#25182aee');
    drawPixelText(ctx, name, 477, 30, ivory, 17, 'left', '', 251);
    drawPixelText(ctx, `${Math.ceil(boss.hp)} / ${boss.maxHp}`, 820, 31, '#ffd492', 15, 'right', '');
    gauge(ctx, 477, 60, 344, 10, boss.hp / boss.maxHp, '#ff675c');
    if (boss.ward) {
      const w = Math.round(344 * wardFloor(boss) / boss.maxHp);
      ctx.fillStyle = '#3999c3'; ctx.fillRect(477,60,w,10);
      ctx.fillStyle = '#96efff'; ctx.fillRect(477,60,w,2);
      for (let i = 0; i < boss.ward; i++) {
        const sx = Math.round(477 + w * (i + .5) / boss.ward);
        ctx.fillStyle = '#f8ffe6';
        ctx.fillRect(sx-1,58,3,14); ctx.fillRect(sx-6,64,13,2); ctx.fillRect(sx-3,62,7,6);
      }
    }
    const ready = p.guardCooldown <= 0;
    const x = 332, y = state.practice ? 22 : 68;
    plate(ctx, x, y, 102, 38, p.guardTimer > 0 ? '#ffe58c' : '#ffedbd80');
    drawPixelText(ctx, touch ? '格挡' : '格挡 F', x+51, y+4, p.guardTimer > 0 ? gold : ready ? mint : '#b8c2d1', 16, 'center', '');
    gauge(ctx, x+12, y+28, 78, 4, 1 - p.guardCooldown / GUARD_COOLDOWN, mint);
    if (state.isBossRush) {
      plate(ctx, 534, 91, 230, 34);
      drawPixelText(ctx, `${state.practice ? '练习' : `连战 ${state.bossRushWave + 1}/6`}　${state.bossRushTimer.toFixed(1)} 秒`, 649, 97, gold, 15, 'center', '');
    }
    if (p.counterTimer <= 0) {
      const cue = guardianCue(state, boss, touch);
      const color = { danger: '#ffab87', open: '#ffe18c', guard: '#8beaff', calm: '#89e8d9' }[cue.tone];
      const pos = boss.x + boss.w/2 - state.cameraX;
      const label = pos < 0 ? `◀ ${cue.name}` : pos > WORLD_VIEW_W ? `${cue.name} ▶` : cue.name;
      plate(ctx, 882, 22, 314, 68, color, cue.tone === 'danger' ? '#3f1b2df2' : '#0c2236f0');
      ctx.fillStyle = color;
      ctx.fillRect(896, 34, 4, 43);
      drawPixelText(ctx, label, 913, 29, color, 18, 'left', '', 261);
      drawPixelText(ctx, cue.hint, 913, 54, ivory, 18, 'left', '', 261);
    }
  } else if (state.stageBannerTimer > 0 && !state.isHomestead && state.mode === 'playing') {
    ctx.save(); ctx.globalAlpha = Math.min(1,state.stageBannerTimer * 1.8);
    const shade = ctx.createLinearGradient(431,0,849,0);
    shade.addColorStop(0,'#07192d00'); shade.addColorStop(.29,'#07192de6'); shade.addColorStop(.71,'#07192de6'); shade.addColorStop(1,'#07192d00');
    ctx.fillStyle = shade; ctx.fillRect(431, 51, 418, 91);
    drawPixelText(ctx, state.level.shortName, 640, 60, ivory, 31, 'center', '#14253d');
    drawPixelText(ctx, state.level.subtitle, 640, 108, gold, 16, 'center', '#14253d'); ctx.restore();
  }
}

export function drawJourney(ctx: Ctx, atlas: SpriteAtlas, state: GameState) {
  const {player:p,level} = state;
  const distance = level.goalTileX * TILE_SIZE;
  const ratio = Math.max(0,Math.min(1, p.x / distance));
  const x = 906;
  plate(ctx, x, 22, 290, 68);
  const clue = level.clues[0]?.clueId;
  drawPixelText(ctx, level.shortName, x + 17, 32, ivory, 18, 'left', '', 153);
  if (clue) {
    ctx.drawImage(atlas.clues[clue].normal, x + 203, 31, 23, 23);
    drawPixelText(ctx, `${p.clues.length}/6`, x + 271, 33, gold, 16, 'right', '');
    const bells = chimeCount(state.saveData.chimes, level.biome);
    for (let i = 0; i < 3; i++) {
      const bx = x + 150 + 15 * i;
      ctx.fillStyle = i < bells ? '#ffdb66' : '#647d8d';
      ctx.fillRect(bx - 3, 39, 7, 8); ctx.fillRect(bx - 5, 45, 11, 3); ctx.fillRect(bx - 1, 49, 3, 2);
    }
  } else if (state.isHomestead) {
    drawPixelText(ctx, `Jett  Lv.${state.cat.affinityLevel}`, x + 271, 33, mint, 16, 'right', '');
  }
  gauge(ctx, x + 18, 67, 254, 4, ratio, gold);
  for (const cp of state.checkpoints) {
    const cx = Math.round(x + 18 + 254 * cp.tileX / level.goalTileX);
    ctx.fillStyle = cp.lit ? '#ffae49' : '#a2adb8'; ctx.fillRect(cx - 2, 64, 5, 10);
  }
  const cursor = Math.round(x + 18 + ratio * 254);
  ctx.fillStyle = ivory; ctx.fillRect(cursor - 4, 65, 8, 8); ctx.fillRect(cursor - 2, 63, 4, 12);
}
