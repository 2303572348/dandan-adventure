import { getBossArenaBounds, getQueenSweepBands } from '../game/enemies';
import { CatState, EnemyState, GameState, JettCostume, WORLD_VIEW_W } from '../game/types';
import { drawPixelGlow, drawPixelLine, drawPixelRibbonTrail } from './pixelRenderer';

export function drawBossAttackMarkers(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  camX: number,
  camY: number
): void {
  if (!state.bossTriggered) return;
  for (const boss of state.enemies) {
    if (boss.alive) drawBossAttackMarker(ctx, state, boss, camX, camY);
  }
}

function drawBossAttackMarker(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  boss: EnemyState,
  camX: number,
  camY: number,
): void {
  if (boss.kind === 'rock_golem') {
    drawGolemAttackMarker(ctx, state, boss, camX, camY);
    return;
  }
  if (boss.kind === 'boss_lava_lizard') {
    drawLizardAttackMarker(ctx, state, boss, camX, camY);
    return;
  }
  if (boss.kind === 'boss_slime') {
    drawSlimeAttackMarker(ctx, state, boss, camX, camY);
    return;
  }
  if (boss.kind === 'boss_mushroom' && boss.state === 'telegraph' && boss.queenSweep) {
    const attack = boss.queenSweep;
    const { left, right } = getBossArenaBounds(state.level);
    const x = left - camX;
    const w = right - left;
    const floor = attack.lane === 'floor';
    const phase = Math.floor(state.elapsedTime * 52) % 24;
    for (const band of getQueenSweepBands(attack)) {
      const y = band.y - camY;
      ctx.fillStyle = floor ? 'rgba(109, 231, 166, 0.18)' : 'rgba(193, 146, 255, 0.19)';
      ctx.fillRect(x, y - band.radius, w, 2 * band.radius);
      ctx.fillStyle = floor ? 'rgba(91, 191, 145, 0.42)' : 'rgba(159, 117, 221, 0.45)';
      ctx.fillRect(x, y - band.radius, w, 1);
      ctx.fillRect(x, y + band.radius - 1, w, 1);
      ctx.fillStyle = floor ? '#a6f2c5' : '#dec5fb';
      for (let offset = phase; offset < w - 6; offset += 24) {
        const dx = attack.direction > 0 ? offset : w - offset;
        ctx.fillRect(x + dx - 4, y - band.radius, 8, 1);
        ctx.fillRect(x + dx - 4, y + band.radius - 1, 8, 1);
        drawPixelLine(ctx, x + dx - attack.direction * 2, y - 2, x + dx + attack.direction * 2, y, ctx.fillStyle);
        drawPixelLine(ctx, x + dx + attack.direction * 2, y, x + dx - attack.direction * 2, y + 2, ctx.fillStyle);
      }
    }
    const tx = Math.round(attack.returnX - camX);
    const ty = Math.round(attack.returnY + boss.h / 2 - camY);
    ctx.fillStyle = '#ffedb0';
    ctx.fillRect(tx - 6, ty, 13, 1);
    ctx.fillRect(tx, ty - 6, 1, 13);
    ctx.fillRect(tx - 1, ty - 1, 3, 3);
    return;
  }
  if (boss.kind === 'boss_crab') {
    const attack = boss.captainAttack;
    if (attack?.kind === 'slam' && attack.landingY !== undefined &&
        (boss.state === 'telegraph' || boss.state === 'jump')) {
      const x = Math.round(attack.landingX - camX);
      const y = Math.round(attack.landingY - camY);
      drawLandingTrim(ctx, x, y, 23, '#15637d', '#a2f6ff', 1);
      ctx.fillStyle = '#a2f6ff';
      ctx.fillRect(x - 2, y - 17, 4, 8);
      ctx.fillRect(x - 5, y - 10, 10, 2);
      ctx.fillRect(x - 2, y - 8, 4, 2);
    } else if (attack?.kind === 'charge' && boss.state === 'telegraph') {
      drawChargeArrows(ctx, state, boss, camX, camY, '#316279', '#abf5ff');
    } else if (boss.state === 'wave_windup') {
      const x = Math.round(boss.x + boss.w / 2 - camX);
      const reach = Math.round(15 + 39 * (1 - boss.stateTimer / 0.34));
      const y = Math.round(boss.y + boss.h - camY);
      ctx.fillStyle = '#2087a9';
      ctx.fillRect(x - reach, y - 4, reach * 2, 4);
      ctx.fillStyle = '#cbfaff';
      ctx.fillRect(x - reach, y - 5, 10, 2);
      ctx.fillRect(x + reach - 10, y - 5, 10, 2);
    }
    return;
  }
  if (boss.kind !== 'boss_scarecrow') return;

  const attack = boss.scarecrowAttack;
  if (attack?.kind === 'toss') {
    for (const target of attack.landings) {
      const airborne = state.projectiles.some((proj) =>
        proj.kind === 'enemy_pumpkin' && proj.fromEnemy && proj.x === target.x
      );
      if (boss.state !== 'telegraph' && !airborne) continue;
      const x = Math.round(target.x - camX);
      const y = target.y - camY;
      const progress = airborne ? 1 : Math.min(1, 1 - boss.stateTimer / 0.76);
      drawLandingTrim(ctx, x, Math.round(y), 12, '#641f30', '#ff7950', progress);
      ctx.fillStyle = '#ffde8a';
      ctx.fillRect(x - 1, y - 12, 2, 6);
      ctx.fillRect(x - 1, y - 4, 2, 2);
    }
  } else if (attack?.kind === 'charge' && boss.state === 'telegraph') {
    drawChargeArrows(ctx, state, boss, camX, camY, '#793440', '#ffd771');
  }
}

function drawLandingTrim(
  ctx: CanvasRenderingContext2D,
  x: number, floor: number, reach: number,
  shade: string, light: string, progress: number,
): void {
  const left = x - reach;
  const right = x + reach;
  ctx.fillStyle = shade;
  ctx.fillRect(left, floor - 4, 2 * reach, 4);
  ctx.fillStyle = light;
  ctx.fillRect(left + 2, floor - 4, Math.round((2 * reach - 4) * Math.max(0, Math.min(1, progress))), 1);
  ctx.fillRect(left, floor - 6, 2, 5);
  ctx.fillRect(right - 2, floor - 6, 2, 5);
  ctx.fillStyle = '#fff1cb';
  ctx.fillRect(left + 2, floor - 5, 3, 1);
  ctx.fillRect(right - 5, floor - 5, 3, 1);
  ctx.fillRect(x - 1, floor - 2, 3, 1);
}

function drawLizardAttackMarker(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  boss: EnemyState,
  camX: number,
  camY: number,
): void {
  const attack = boss.lavaAttack;
  if (!attack) return;
  if (attack.kind === 'rush') {
    if (boss.state !== 'telegraph') return;
    const bounds = getBossArenaBounds(state.level);
    const start = boss.facing > 0 ? boss.x + boss.w : boss.x;
    const noseAtStop = attack.stopX + boss.facing * boss.w / 2;
    const end = Math.max(bounds.left, Math.min(bounds.right, noseAtStop));
    drawRushBand(
      ctx, start - camX, end - camX, attack.laneY + 13 - camY, 26, boss.facing, state.elapsedTime,
      'rgba(255, 124, 80, 0.2)', '#ffbc81',
    );
    return;
  }

  for (const landing of attack.landings) {
    const airborne = state.projectiles.some((projectile) =>
      projectile.fromEnemy && projectile.kind === 'magma_ball' && Math.abs(projectile.x - landing.x) < 1
    );
    if (boss.state !== 'telegraph' && !airborne) continue;
    const x = Math.round(landing.x - camX);
    const y = Math.round(landing.y - camY);
    ctx.fillStyle = 'rgba(251, 115, 85, 0.24)';
    ctx.fillRect(x - 9, y - 18, 18, 18);
    drawLandingTrim(ctx, x, y, 9, '#8d383d', '#ffc68f', 1);
    ctx.fillStyle = '#ffc68f';
    ctx.fillRect(x - 2, y - 12, 4, 4);
    ctx.fillStyle = '#ffefba';
    ctx.fillRect(x - 1, y - 1, 2, 2);
    if (!airborne) {
      const sparkY = y - 84 + Math.round(Math.sin(state.elapsedTime * 11) * 3);
      ctx.fillStyle = '#f69a6e';
      ctx.fillRect(x - 3, sparkY, 7, 2);
      ctx.fillRect(x, sparkY - 3, 2, 7);
    }
  }
}

function drawSlimeAttackMarker(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  boss: EnemyState,
  camX: number,
  camY: number,
): void {
  const attack = boss.finalAttack;
  if (!attack || (boss.state !== 'telegraph' && boss.state !== 'jump')) return;
  const green = boss.phase === 1;
  const violet = boss.phase === 2;
  const bright = green ? '#d7f2a1' : violet ? '#e7c3ff' : '#ffe4a1';
  const haze = green ? 'rgba(157, 218, 128, 0.22)' : violet ? 'rgba(183, 114, 241, 0.24)' : 'rgba(255, 196, 115, 0.25)';

  if (attack.kind === 'charge') {
    if (boss.state !== 'telegraph') return;
    const bounds = getBossArenaBounds(state.level);
    const start = boss.facing > 0 ? boss.x + boss.w : boss.x;
    const end = Math.max(bounds.left, Math.min(bounds.right, start + boss.facing * 154));
    drawRushBand(
      ctx, start - camX, end - camX, attack.laneY - camY, boss.h, boss.facing, state.elapsedTime,
      haze, bright,
    );
  } else if (attack.kind === 'stars') {
    if (boss.state !== 'telegraph') return;
    const originX = boss.x + boss.w / 2;
    const originY = boss.y + boss.h / 2;
    const direction = Math.atan2(attack.center.y - originY, attack.center.x - originX);
    const phase = Math.floor(state.elapsedTime * 63) % 16;
    for (const angle of [-0.4, -0.2, 0, 0.2, 0.4]) {
      const ray = direction + angle;
      for (let d = 16 + phase; d < 176; d += 16) {
        const x = Math.round(originX - camX + Math.cos(ray) * d);
        const y = Math.round(originY - camY + Math.sin(ray) * d);
        ctx.fillStyle = haze;
        ctx.fillRect(x - 3, y - 3, 7, 7);
        ctx.fillStyle = bright;
        ctx.fillRect(x, y, 2, 2);
      }
    }
  } else {
    const x = Math.round(attack.landing.x - camX);
    const y = Math.round(attack.landing.y - camY);
    ctx.fillStyle = haze;
    ctx.fillRect(x - 26, y - 18, 52, 18);
    ctx.fillStyle = bright;
    ctx.fillRect(x - 24, y - 2, 48, 2);
    ctx.fillRect(x - 26, y - 9, 2, 7);
    ctx.fillRect(x + 24, y - 9, 2, 7);
    drawPixelLine(ctx, x - 6, y - 18, x, y - 12, bright);
    drawPixelLine(ctx, x, y - 12, x + 6, y - 18, bright);
    if (attack.kind === 'dive') {
      const pulse = Math.floor(state.elapsedTime * 58) % 12;
      ctx.fillStyle = haze;
      for (let d = 25 + pulse; d < 94; d += 12) ctx.fillRect(x - 2, y - d, 4, 7);
    }
  }
}

function drawRushBand(
  ctx: CanvasRenderingContext2D,
  start: number,
  end: number,
  floor: number,
  height: number,
  facing: 1 | -1,
  elapsed: number,
  haze: string,
  bright: string,
): void {
  if ((end - start) * facing <= 0) return;
  const l = Math.max(-14, Math.round(Math.min(start, end)));
  const r = Math.min(WORLD_VIEW_W + 14, Math.round(Math.max(start, end)));
  if (l >= r) return;
  const y = Math.round(floor);
  ctx.fillStyle = haze;
  ctx.fillRect(l, y - height, r - l, height);
  ctx.fillStyle = bright;
  ctx.fillRect(l, y - 1, r - l, 1);
  ctx.fillRect(l, y - height, 2, 4);
  ctx.fillRect(r - 2, y - height, 2, 4);
  const offset = Math.floor(elapsed * 54) % 18;
  for (let dx = offset; dx < r - l; dx += 18) {
    const x = facing > 0 ? l + dx : r - dx;
    drawPixelLine(ctx, x - 4 * facing, y - 11, x + 2 * facing, y - 7, bright);
    drawPixelLine(ctx, x + 2 * facing, y - 7, x - 4 * facing, y - 3, bright);
  }
}

function drawGolemAttackMarker(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  boss: EnemyState,
  camX: number,
  camY: number,
): void {
  const attack = boss.golemAttack;
  if (!attack) return;
  const phase = Math.floor(state.elapsedTime * 52);
  const amber = '#ffd592';
  if (attack.kind === 'boulder') {
    if (boss.state !== 'telegraph') return;
    const arena = getBossArenaBounds(state.level);
    const facing = boss.facing;
    const origin = boss.x + boss.w / 2 + facing * 22;
    const start = Math.max(-20, Math.round((facing > 0 ? origin : arena.left) - camX));
    const end = Math.min(WORLD_VIEW_W + 20, Math.round((facing > 0 ? arena.right : origin) - camX));
    if (end <= start) return;
    const y = Math.round(attack.laneY - camY);
    ctx.fillStyle = 'rgba(246, 154, 99, 0.15)';
    ctx.fillRect(start, y - 12, end - start, 24);
    for (let dx = phase % 20; dx < end - start; dx += 20) {
      const x = facing > 0 ? start + dx : end - dx;
      ctx.fillStyle = '#673e50';
      ctx.fillRect(x - 5, y + 8, 10, 3);
      drawPixelLine(ctx, x - 3 * facing, y + 3, x + 2 * facing, y + 7, amber);
      drawPixelLine(ctx, x + 2 * facing, y + 7, x - 3 * facing, y + 11, amber);
    }
    return;
  }

  if (boss.state !== 'telegraph' && boss.state !== 'jump') return;
  const impactX = Math.round(attack.impact.x - camX);
  const impactY = Math.round(attack.impact.y - camY);
  const reach = 32;
  ctx.fillStyle = 'rgba(250, 134, 118, 0.13)';
  ctx.fillRect(impactX - reach, impactY - 22, 2 * reach, 22);
  ctx.fillStyle = attack.onSeam ? 'rgba(139, 239, 210, 0.34)' : 'rgba(250, 134, 118, 0.25)';
  ctx.fillRect(impactX - reach + 2, impactY - 6, 2 * reach - 4, 7);
  drawLandingTrim(ctx, impactX, impactY, reach, '#683d50', attack.onSeam ? '#bfffe3' : amber, 1);
  drawPixelLine(ctx, impactX - 5, impactY - 16, impactX + 5, impactY - 7, amber);
  drawPixelLine(ctx, impactX + 5, impactY - 16, impactX - 5, impactY - 7, amber);

  for (const drop of attack.drops) {
    const x = Math.round(drop.x - camX);
    const y = Math.round(drop.y - camY);
    const top = y - 82;
    ctx.fillStyle = 'rgba(168, 206, 255, 0.3)';
    for (let yy = top + 7 + phase % 11; yy < y - 8; yy += 11) {
      ctx.fillRect(x, yy, 1, 4);
    }
    drawPixelLine(ctx, x - 8, top - 4, x - 3, top - 1, '#8db6da');
    drawPixelLine(ctx, x - 3, top - 1, x + 2, top + 3, '#d6e8fb', 2);
    drawPixelLine(ctx, x + 2, top + 3, x + 8, top - 2, '#8db6da');
    drawLandingTrim(ctx, x, y, 8, '#44476d', '#c1d0fa', 1);
    ctx.fillStyle = '#e9f2ff';
    ctx.fillRect(x - 1, y - 8, 2, 4);
  }
}

function drawChargeArrows(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  boss: EnemyState,
  camX: number,
  camY: number,
  shadow: string,
  highlight: string,
): void {
  const start = boss.facing > 0 ? boss.x + boss.w : boss.x;
  const { left, right } = getBossArenaBounds(state.level);
  const y = Math.round(boss.y + boss.h - camY);
  const offset = Math.floor(state.elapsedTime * 72) % 12;
  for (let distance = 3 + offset; distance < 124; distance += 12) {
    const worldX = start + boss.facing * distance;
    if (worldX < left || worldX > right) break;
    const x = Math.round(worldX - camX);
    ctx.fillStyle = shadow;
    ctx.fillRect(x - 3, y - 4, 7, 4);
    ctx.fillStyle = highlight;
    ctx.fillRect(x - 2, y - 4, 5, 2);
    ctx.fillRect(x + boss.facing * 2, y - 6, 2, 4);
    ctx.fillStyle = '#fff0bc';
    ctx.fillRect(x + boss.facing * 2, y - 6, 1, 1);
  }
}

export function drawCrystalRoller(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  angle: number,
  deflected: boolean,
): void {
  const r = Math.round(radius);
  const bevel = Math.max(2, Math.round(r / 3));
  const shell = deflected ? '#b67851' : '#6786a2';
  const edge = deflected ? '#f7be69' : '#83deef';
  const core = deflected ? '#fff1b5' : '#dafffc';
  ctx.fillStyle = '#25243d';
  ctx.fillRect(x - r, y - r + bevel, 2 * r, 2 * (r - bevel));
  ctx.fillRect(x - r + bevel, y - r, 2 * (r - bevel), 2 * r);
  ctx.fillStyle = shell;
  ctx.fillRect(x - r + 2, y - r + bevel + 1, 2 * r - 4, 2 * (r - bevel) - 2);
  ctx.fillRect(x - r + bevel + 1, y - r + 2, 2 * (r - bevel) - 2, 2 * r - 4);
  if (r >= 5) {
    drawPixelLine(ctx, x - r + 2, y - 1, x - 1, y - r + 2, edge);
    drawPixelLine(ctx, x + 1, y + r - 2, x + r - 2, y + 1, '#3d4363');
  }
  const orbit = r - 3;
  const tipX = x + Math.round(Math.cos(angle) * orbit);
  const tipY = y + Math.round(Math.sin(angle) * orbit);
  const tailX = x - Math.round(Math.cos(angle) * orbit * 0.67);
  const tailY = y - Math.round(Math.sin(angle) * orbit * 0.67);
  drawPixelLine(ctx, tailX, tailY, x, y, edge, 2);
  drawPixelLine(ctx, x, y, tipX, tipY, core, 2);
  ctx.fillStyle = edge;
  ctx.fillRect(x - Math.round(Math.sin(angle) * orbit * 0.7), y + Math.round(Math.cos(angle) * orbit * 0.7), 2, 2);
}

export function drawGolemCore(
  ctx: CanvasRenderingContext2D,
  boss: EnemyState,
  x: number,
  y: number,
  t: number,
): void {
  const charged = boss.state === 'telegraph' || boss.state === 'jump';
  const exposed = boss.state === 'staggered';
  const recovering = boss.state === 'recover';
  const cx = x + 14;
  const cy = y + 14;
  if (charged || exposed || recovering) {
    drawPixelGlow(ctx, cx, cy, exposed ? 15 : 12, exposed ? 'mint' : 'ember',
      0.22 + 0.1 * Math.sin(t * 11));
  }
  if (exposed || recovering) {
    ctx.fillStyle = exposed ? 'rgba(135, 255, 221, 0.32)' : 'rgba(255, 196, 121, 0.24)';
    ctx.fillRect(cx - 9, cy - 5, 19, 11);
    ctx.fillRect(cx - 5, cy - 9, 11, 19);
    ctx.fillStyle = '#283340';
    ctx.fillRect(cx - 5, cy - 4, 11, 9);
    ctx.fillStyle = exposed ? '#85ffe0' : '#ffca86';
    ctx.fillRect(cx - 4, cy - 2, 9, 5);
    ctx.fillRect(cx - 2, cy - 4, 5, 9);
    ctx.fillStyle = exposed ? '#369ba8' : '#c05b60';
    ctx.fillRect(cx + 1, cy + 2, 3, 2);
    ctx.fillRect(cx + 3, cy, 2, 2);
    ctx.fillStyle = '#fff8db';
    ctx.fillRect(cx - 1, cy - 2, 3, 4);
    ctx.fillRect(cx - 3, cy - 2, 1, 2);
    if (exposed) {
      const orbit = Math.round(Math.sin(t * 9) * 2);
      ctx.fillRect(cx + 8, cy - 7 + orbit, 2, 2);
      ctx.fillRect(cx - 9, cy + 3 - orbit, 2, 2);
    }
  } else if (charged) {
    ctx.fillStyle = 'rgba(255, 195, 127, 0.25)';
    ctx.fillRect(cx - 8, cy - 4, 17, 8);
    ctx.fillStyle = '#ffc080';
    ctx.fillRect(cx - 2, cy - 2, 5, 5);
    ctx.fillStyle = '#fff3b9';
    ctx.fillRect(cx, cy - 1, 2, 2);
    if (boss.golemAttack?.kind === 'boulder') {
      drawCrystalRoller(ctx, boss.facing > 0 ? x + 31 : x - 3, y + 16, 5, t * 5, false);
    }
  }
}

export function drawJettCostumeOverlay(
  ctx: CanvasRenderingContext2D,
  costume: JettCostume,
  drawX: number,
  drawY: number,
  cat: CatState,
  t: number
): void {
  if (costume === 'none') return;

  // Compute anchor around Jett's head/neck depending on facing & pose!
  const isLoaf = cat.idleAction === 'loaf' || cat.hugTimer > 0;
  const headX = cat.facing > 0 ? drawX + 16 : drawX + 5;
  const headY = drawY + (isLoaf ? 4 : 2);
  const neckX = cat.facing > 0 ? drawX + 14 : drawX + 7;
  const neckY = drawY + (isLoaf ? 9 : 8);

  if (costume === 'scarf') {
    const flutter = Math.round(Math.sin(t * 9) * 1.8);
    const tailX = neckX - cat.facing * 8;
    drawPixelRibbonTrail(ctx, [
      { x: tailX, y: neckY + 2 + flutter },
      { x: neckX - cat.facing * 5, y: neckY + 2 - flutter },
      { x: neckX, y: neckY + 1 },
    ], '#97213a', '#ff8276', 3);
    ctx.fillStyle = '#8c1d24';
    ctx.fillRect(neckX - 3, neckY, 7, 3);
    ctx.fillStyle = '#e83b44';
    ctx.fillRect(neckX - 2, neckY, 5, 2);
    ctx.fillStyle = '#ffe56b';
    ctx.fillRect(tailX, neckY + 2 + flutter, 1, 1);
    ctx.fillStyle = '#ffa08a';
    ctx.fillRect(neckX - 1, neckY, 2, 1);
  } else if (costume === 'bow') {
    // Cute bright pink ribbon bow between Jett's ears!
    ctx.fillStyle = '#9e2658';
    ctx.fillRect(headX - 3, headY - 2, 7, 4);
    ctx.fillStyle = '#ff6ea8';
    ctx.fillRect(headX - 2, headY - 1, 2, 2);
    ctx.fillRect(headX + 1, headY - 1, 2, 2);
    ctx.fillStyle = '#fff0f7';
    ctx.fillRect(headX, headY - 1, 1, 2);
    ctx.fillStyle = '#ffb9d6';
    ctx.fillRect(headX - 2, headY - 2, 2, 1);
    ctx.fillRect(headX + 2, headY - 2, 1, 1);
  } else if (costume === 'straw_hat') {
    // Miniature Stardew farmer straw hat matching Xiao Jing!
    ctx.fillStyle = '#5c3416';
    ctx.fillRect(headX - 5, headY - 1, 11, 2);
    ctx.fillStyle = '#f2cc63';
    ctx.fillRect(headX - 4, headY - 1, 9, 1);
    ctx.fillRect(headX - 3, headY - 4, 7, 3);
    ctx.fillStyle = '#e84848';
    ctx.fillRect(headX - 3, headY - 2, 7, 1);
    ctx.fillStyle = '#fff3ad';
    ctx.fillRect(headX - 2, headY - 4, 4, 1);
    ctx.fillStyle = '#bc7b36';
    ctx.fillRect(headX + 2, headY - 3, 2, 1);
  } else if (costume === 'eyepatch') {
    // Dashing pirate eyepatch across Jett's front eye!
    ctx.fillStyle = '#241c24';
    ctx.fillRect(headX - 3, headY + 2, 7, 1);
    const patchX = cat.facing > 0 ? headX + 1 : headX - 2;
    ctx.fillRect(patchX, headY + 2, 3, 3);
    ctx.fillStyle = '#775167';
    ctx.fillRect(patchX, headY + 2, 2, 1);
    ctx.fillStyle = '#ffd852';
    ctx.fillRect(patchX + 1, headY + 3, 1, 1);
  } else if (costume === 'crown') {
    // Gleaming golden cat-king crown with ruby centerpiece!
    ctx.fillStyle = '#7a4510';
    ctx.fillRect(headX - 4, headY - 5, 9, 5);
    ctx.fillStyle = '#ffe14d';
    ctx.fillRect(headX - 3, headY - 4, 7, 3);
    ctx.fillRect(headX - 3, headY - 6, 2, 2);
    ctx.fillRect(headX, headY - 7, 2, 3);
    ctx.fillRect(headX + 3, headY - 6, 2, 2);
    ctx.fillStyle = '#ff4d6d';
    ctx.fillRect(headX, headY - 3, 2, 2);
    ctx.fillStyle = '#fff7bb';
    ctx.fillRect(headX, headY - 7, 1, 2);
    ctx.fillRect(headX - 3, headY - 4, 2, 1);
    ctx.fillRect(headX, headY - 3, 1, 1);
  }
}

export function drawCustomBiomeBoss(
  ctx: CanvasRenderingContext2D,
  e: EnemyState,
  sx: number,
  sy: number,
  flash: boolean,
  t: number
): boolean {
  const bob = Math.round(Math.sin(t * 6) * 1.5);
  const sqY = e.squashTimer > 0 ? 2 : 0;
  const f = e.facing;

  if (e.kind === 'boss_scarecrow') {
    const raisedPumpkin = e.state === 'telegraph' && e.scarecrowAttack?.kind === 'toss';
    const loweredScythe = e.state === 'telegraph' && e.scarecrowAttack?.kind === 'charge';
    const exposed = e.state === 'recover';
    sy += loweredScythe ? 4 : exposed ? 3 : 0;
    const bodyColor = flash ? '#ffffff' : '#c97834';
    const cloakColor = flash ? '#ffffff' : '#573c7a';
    const pumpColor = flash ? '#ffffff' : exposed ? '#ffc14f' : '#ff7b24';

    // Wooden post & fluttering straw cloak
    ctx.fillStyle = '#3d1f0e';
    ctx.fillRect(sx + 11, sy + 20 + sqY, 8, 14);
    ctx.fillStyle = bodyColor;
    ctx.fillRect(sx + 12, sy + 21 + sqY, 6, 13);
    // Tattered purple farmer poncho
    ctx.fillStyle = '#2e1a47';
    ctx.fillRect(sx + 4, sy + 12 + bob + sqY, 22, 14);
    ctx.fillStyle = cloakColor;
    ctx.fillRect(sx + 5, sy + 13 + bob + sqY, 20, 11);
    // Straw tufts sticking out of sleeves
    ctx.fillStyle = '#f2cc66';
    ctx.fillRect(sx + 1, sy + 15 + bob, 4, 4);
    ctx.fillRect(sx + 25, sy + 15 + bob, 4, 4);
    // Glowing Jack-o'-lantern head!
    ctx.fillStyle = '#471d0c';
    ctx.fillRect(sx + 5, sy + 1 + bob + sqY, 20, 15);
    ctx.fillStyle = pumpColor;
    ctx.fillRect(sx + 6, sy + 2 + bob + sqY, 18, 13);
    ctx.fillStyle = '#ffad42';
    ctx.fillRect(sx + 10, sy + 2 + bob + sqY, 10, 12);
    // Glowing fiery eyes & grin
    ctx.fillStyle = '#fff599';
    ctx.fillRect(sx + 9, sy + 6 + bob + sqY, 3, 3);
    ctx.fillRect(sx + 18, sy + 6 + bob + sqY, 3, 3);
    ctx.fillRect(sx + 9, sy + 11 + bob + sqY, 12, 2);
    // Pointy witch-farmer hat
    ctx.fillStyle = '#3b2416';
    ctx.fillRect(sx + 2, sy + bob + sqY, 26, 3);
    ctx.fillRect(sx + 8, sy - 6 + bob + sqY, 14, 6);
    ctx.fillStyle = '#e84848';
    ctx.fillRect(sx + 8, sy - 1 + bob + sqY, 14, 2);
    if (!flash) {
      const headY = sy + bob + sqY;
      ctx.fillStyle = '#7c5596';
      ctx.fillRect(sx + 6, headY + 15, 3, 5);
      ctx.fillRect(sx + 23, headY + 17, 2, 4);
      ctx.fillStyle = '#362551';
      ctx.fillRect(sx + 7, headY + 22, 6, 2);
      ctx.fillRect(sx + 19, headY + 21, 4, 3);
      ctx.fillStyle = '#8b502a';
      ctx.fillRect(sx + 15, sy + 27 + sqY, 1, 6);
      ctx.fillStyle = '#b8452d';
      ctx.fillRect(sx + 22, headY + 4, 1, 8);
      ctx.fillStyle = '#ffdb79';
      ctx.fillRect(sx + 11, headY + 3, 5, 1);
      ctx.fillRect(sx + 10, headY + 11, 3, 1);
      ctx.fillStyle = '#896040';
      ctx.fillRect(sx + 9, headY - 5, 7, 1);
      ctx.fillRect(sx + 4, headY + 1, 5, 1);
    }
    if (exposed) {
      ctx.fillStyle = '#351f4a';
      ctx.fillRect(sx + 10, sy + 16 + bob, 10, 9);
      ctx.fillStyle = '#ffb53b';
      ctx.fillRect(sx + 12, sy + 17 + bob, 6, 6);
      ctx.fillStyle = '#fff1b3';
      ctx.fillRect(sx + 14, sy + 16 + bob, 2, 8);
      ctx.fillRect(sx + 11, sy + 19 + bob, 8, 2);
    }
    if (raisedPumpkin) {
      const px = sx + (f > 0 ? 23 : -6);
      ctx.fillStyle = '#592522';
      ctx.fillRect(px, sy - 11, 13, 10);
      ctx.fillStyle = '#ff892b';
      ctx.fillRect(px + 1, sy - 10, 11, 8);
      ctx.fillStyle = '#ffce65';
      ctx.fillRect(px + 5, sy - 10, 3, 7);
      ctx.fillStyle = '#9ad375';
      ctx.fillRect(px + 5, sy - 14, 3, 4);
    }
    // Gleaming curved scythe!
    const swing = e.state === 'charge' ? Math.round(Math.sin(t * 28) * 6) : loweredScythe ? 8 : 0;
    const scX = f > 0 ? sx + 26 : sx - 6;
    ctx.fillStyle = '#6e401f';
    ctx.fillRect(scX + 2, sy + 6 + swing, 3, 22);
    ctx.fillStyle = '#d9ecf5';
    ctx.fillRect(f > 0 ? scX + 3 : scX - 7, sy + 4 + swing, 10, 4);
    const bladeX = f > 0 ? scX + 3 : scX - 7;
    ctx.fillStyle = '#829bbd';
    ctx.fillRect(bladeX + (f > 0 ? 0 : 3), sy + 7 + swing, 7, 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(f > 0 ? scX + 5 : scX - 5, sy + 5 + swing, 7, 2);
    return true;
  }

  if (e.kind === 'boss_crab') {
    const shell = flash ? '#ffffff' : '#d93832';
    const hi = flash ? '#ffffff' : '#ff7b59';
    const raisingClaws = e.state === 'telegraph' && e.captainAttack?.kind === 'slam';
    const braced = e.state === 'telegraph' && e.captainAttack?.kind === 'charge';
    const open = e.state === 'staggered';
    const clawSnap = raisingClaws ? -11 : braced ? 2 : Math.round(Math.sin(t * 9) * 2);

    // 6 thick scuttling crab legs
    ctx.fillStyle = '#6e1b18';
    for (let i = 0; i < 3; i++) {
      const legBob = (Math.floor(t * 10) + i) % 2 === 0 ? 0 : 2;
      ctx.fillRect(sx + 2 + i * 5, sy + 22 - legBob, 3, 6 + legBob);
      ctx.fillRect(sx + 20 + i * 5, sy + 22 - legBob, 3, 6 + legBob);
    }
    // Giant domed armored shell
    ctx.fillStyle = '#4f1414';
    ctx.fillRect(sx + 3, sy + 7 + sqY, 30, 17);
    ctx.fillStyle = shell;
    ctx.fillRect(sx + 4, sy + 8 + sqY, 28, 15);
    ctx.fillStyle = hi;
    ctx.fillRect(sx + 8, sy + 9 + sqY, 20, 5);
    if (!flash) {
      ctx.fillStyle = '#9a2c43';
      ctx.fillRect(sx + 5, sy + 19 + sqY, 26, 3);
      ctx.fillRect(sx + 8, sy + 17 + sqY, 1, 3);
      ctx.fillRect(sx + 27, sy + 15 + sqY, 2, 5);
      ctx.fillStyle = '#ffba8b';
      ctx.fillRect(sx + 8, sy + 10 + sqY, 8, 1);
      ctx.fillRect(sx + 17, sy + 11 + sqY, 3, 1);
      ctx.fillRect(sx + 28, sy + 14 + sqY, 2, 1);
    }
    // Pirate Captain Tricorne Hat with Gold Skull!
    ctx.fillStyle = '#241c2e';
    ctx.fillRect(sx + 5, sy + sqY, 26, 7);
    ctx.fillRect(sx + 10, sy - 4 + sqY, 16, 5);
    ctx.fillStyle = '#ffe052';
    ctx.fillRect(sx + 6, sy + 5 + sqY, 24, 2);
    ctx.fillRect(sx + 16, sy - 1 + sqY, 4, 4);
    // Angry eyes (one with pirate eyepatch!)
    ctx.fillStyle = '#fffce0';
    ctx.fillRect(sx + 10, sy + 12 + sqY, 4, 4);
    ctx.fillStyle = '#1d1414';
    ctx.fillRect(sx + 11, sy + 13 + sqY, 2, 2);
    ctx.fillRect(sx + 21, sy + 12 + sqY, 5, 4);
    const rearX = f > 0 ? sx - 3 : sx + 29;
    ctx.fillStyle = '#963734';
    ctx.fillRect(rearX, sy + 15, 9, 8);
    ctx.fillStyle = '#ffcb77';
    ctx.fillRect(rearX + 3, sy + 17, 4, 4);
    const guardX = f > 0 ? sx + 29 : sx - 9;
    const guardY = sy + (open ? 18 : 6 + clawSnap);
    ctx.fillStyle = '#6b222a';
    ctx.fillRect(guardX, guardY + 2, 16, 13);
    ctx.fillStyle = open ? '#e88f64' : '#fd6553';
    ctx.fillRect(guardX + 1, guardY + 3, 14, 10);
    ctx.fillStyle = raisingClaws ? '#abf5ff' : '#ffcb78';
    ctx.fillRect(guardX + 2, guardY, 12, 3);
    ctx.fillStyle = '#fff4c4';
    ctx.fillRect(guardX + 5, guardY + 6, 6, 2);
    ctx.fillStyle = '#a63246';
    ctx.fillRect(guardX + 3, guardY + 12, 10, 2);
    ctx.fillStyle = '#ff9774';
    ctx.fillRect(guardX + 3, guardY + 5, 2, 4);
    if (open) {
      ctx.fillStyle = '#c6fbff';
      ctx.fillRect(sx + 12, sy - 8 + bob, 3, 3);
      ctx.fillRect(sx + 24, sy - 11 - bob, 4, 4);
    }
    return true;
  }

  if (e.kind === 'boss_mushroom') {
    const warding = e.state === 'telegraph';
    const upper = e.queenSweep?.lane === 'canopy';
    const glowPulse = (warding ? 0.36 : 0.22) + Math.sin(t * 7) * 0.09;
    drawPixelGlow(ctx, sx + 16, sy + 14, 24, upper ? 'violet' : 'mint', glowPulse);

    // Flowing glowing dress stem
    ctx.fillStyle = '#2d1c45';
    ctx.fillRect(sx + 8, sy + 15 + bob, 16, 17);
    ctx.fillStyle = flash ? '#ffffff' : '#ede0ff';
    ctx.fillRect(sx + 10, sy + 16 + bob, 12, 15);
    // Regal cute eyes
    ctx.fillStyle = '#331c54';
    ctx.fillRect(sx + 12, sy + 20 + bob, 2, 3);
    ctx.fillRect(sx + 18, sy + 20 + bob, 2, 3);
    ctx.fillStyle = '#ff94c2';
    ctx.fillRect(sx + 10, sy + 23 + bob, 2, 2);
    ctx.fillRect(sx + 20, sy + 23 + bob, 2, 2);
    // Huge Royal Glowing Bioluminescent Mushroom Cap!
    ctx.fillStyle = '#261442';
    ctx.fillRect(sx - 2, sy + 3 + bob, 36, 14);
    ctx.fillRect(sx + 4, sy - 2 + bob, 24, 6);
    ctx.fillStyle = flash ? '#ffffff' : '#8b5cf6';
    ctx.fillRect(sx, sy + 4 + bob, 32, 11);
    ctx.fillRect(sx + 6, sy - 1 + bob, 20, 6);
    if (!flash) {
      ctx.fillStyle = '#5d389d';
      ctx.fillRect(sx + 1, sy + 13 + bob, 30, 2);
      ctx.fillRect(sx + 28, sy + 8 + bob, 3, 5);
      ctx.fillStyle = '#c599ff';
      ctx.fillRect(sx + 7, sy + bob, 17, 1);
      ctx.fillRect(sx + 2, sy + 5 + bob, 10, 1);
      ctx.fillStyle = '#b49ad1';
      ctx.fillRect(sx + 11, sy + 27 + bob, 10, 3);
      ctx.fillRect(sx + 19, sy + 25 + bob, 2, 3);
    }
    // Glowing cyan spots & tiny star crown
    ctx.fillStyle = '#8ef7ff';
    ctx.fillRect(sx + 4, sy + 7 + bob, 5, 4);
    ctx.fillRect(sx + 15, sy + 3 + bob, 6, 4);
    ctx.fillRect(sx + 24, sy + 8 + bob, 4, 4);
    ctx.fillStyle = '#ffe566';
    ctx.fillRect(sx + 12, sy - 5 + bob, 8, 4);
    ctx.fillStyle = '#f3ffef';
    ctx.fillRect(sx + 5, sy + 7 + bob, 2, 1);
    ctx.fillRect(sx + 16, sy + 3 + bob, 3, 2);
    ctx.fillRect(sx + 25, sy + 8 + bob, 2, 1);
    ctx.fillStyle = '#fff4b0';
    ctx.fillRect(sx + 13, sy - 5 + bob, 4, 1);
    if (e.state === 'recover') {
      ctx.fillStyle = '#fff1bb';
      ctx.fillRect(sx - 5, sy + 13 + bob, 3, 3);
      ctx.fillRect(sx + 35, sy + 17 - bob, 3, 3);
    }
    return true;
  }

  if (e.kind === 'boss_lava_lizard') {
    // Stage 5 Boss: 熔岩炎魔蜥 (Armored Magma Salamander with glowing dorsal spikes — pogo S+J its back!)
    const body = flash ? '#ffffff' : '#8f251b';
    const belly = flash ? '#ffffff' : '#ff9633';
    const runBob = e.state === 'charge' ? Math.round(Math.sin(t * 24) * 2) : 0;
    const exposed = e.state === 'recover' || e.state === 'staggered';

    // Thick volcanic tail
    const tailX = f > 0 ? sx - 9 : sx + 37;
    ctx.fillStyle = '#471212';
    ctx.fillRect(tailX, sy + 14 + runBob, 10, 8);
    ctx.fillStyle = '#ff6b1a';
    ctx.fillRect(tailX + 2, sy + 16 + runBob, 6, 4);
    // Heavy armored magma body
    ctx.fillStyle = '#3b1010';
    ctx.fillRect(sx + 1, sy + 7 + sqY + runBob, 36, 18);
    ctx.fillStyle = body;
    ctx.fillRect(sx + 3, sy + 9 + sqY + runBob, 32, 14);
    ctx.fillStyle = belly;
    ctx.fillRect(sx + 6, sy + 18 + sqY + runBob, 26, 5);
    if (!flash) {
      const bodyY = sy + sqY + runBob;
      for (let i = 0; i < 4; i++) {
        const plateX = sx + 5 + i * 7;
        ctx.fillStyle = '#602033';
        ctx.fillRect(plateX + 1, bodyY + 11, 5, 6);
        ctx.fillStyle = '#bc4d43';
        ctx.fillRect(plateX, bodyY + 10, 5, 2);
        ctx.fillStyle = '#ffb459';
        ctx.fillRect(plateX + 1, bodyY + 18 + i % 2, 3, 1);
      }
      ctx.fillStyle = '#d34d35';
      ctx.fillRect(sx + 6, bodyY + 22, 26, 1);
    }
    // Glowing incandescent molten dorsal fins along back (visual cue for S+J pogo!)
    for (let i = 0; i < 4; i++) {
      const finX = sx + 6 + i * 7;
      const finY = sy + 3 + sqY + runBob;
      ctx.fillStyle = i % 2 === 0 ? '#ffe566' : '#ff7b24';
      ctx.fillRect(finX, finY + 2, 5, 4);
      ctx.fillRect(finX + 1, finY, 3, 2);
      ctx.fillStyle = '#fff4a9';
      ctx.fillRect(finX + 1, finY, 1, 3);
      ctx.fillStyle = '#e44835';
      ctx.fillRect(finX + 4, finY + 4, 1, 2);
    }
    if (exposed) {
      const cx = sx + (f > 0 ? 14 : 25);
      const cy = sy + sqY + 3;
      ctx.fillStyle = 'rgba(255, 206, 140, 0.29)';
      ctx.fillRect(cx - 10, cy - 6, 21, 11);
      ctx.fillStyle = '#713b48';
      ctx.fillRect(cx - 7, cy - 2, 15, 7);
      ctx.fillStyle = e.state === 'staggered' ? '#9df3cf' : '#fff0ac';
      ctx.fillRect(cx - 5, cy - 3, 11, 6);
      ctx.fillRect(cx - 2, cy - 5, 5, 10);
      ctx.fillStyle = '#fffed7';
      ctx.fillRect(cx, cy - 3, 2, 6);
      const pulse = Math.round(Math.abs(Math.sin(t * 8)) * 3);
      ctx.fillRect(cx - 1, cy - 10 - pulse, 4, 2);
    }
    // Fierce horned snout & glowing amber eye
    const headX = f > 0 ? sx + 28 : sx - 4;
    ctx.fillStyle = '#3b1010';
    ctx.fillRect(headX, sy + 8 + sqY + runBob, 14, 13);
    ctx.fillStyle = body;
    ctx.fillRect(headX + 1, sy + 9 + sqY + runBob, 12, 11);
    ctx.fillStyle = '#fff599';
    ctx.fillRect(f > 0 ? headX + 7 : headX + 3, sy + 11 + sqY + runBob, 3, 3);
    ctx.fillStyle = '#ffe566';
    ctx.fillRect(f > 0 ? headX + 9 : headX + 1, sy + 17 + sqY + runBob, 3, 2);
    if (!flash) {
      const eyeX = f > 0 ? headX + 7 : headX + 3;
      const headY = sy + sqY + runBob;
      ctx.fillStyle = '#f56b46';
      ctx.fillRect(eyeX - 1, headY + 10, 5, 1);
      ctx.fillStyle = '#792c38';
      ctx.fillRect(eyeX + 1, headY + 12, 1, 2);
      ctx.fillStyle = '#ffc672';
      ctx.fillRect(f > 0 ? headX + 10 : headX + 1, headY + 16, 2, 1);
    }
    return true;
  }

  return false;
}
