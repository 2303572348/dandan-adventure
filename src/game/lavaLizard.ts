import { isSolidTile, moveAndCollide } from './physics';
import { EnemyState, GameAudioEvents, GameState, TILE_SIZE } from './types';

export function updateLavaLizard(
  state: GameState,
  boss: EnemyState,
  dxToPlayer: number,
  dt: number,
  left: number,
  right: number,
  audio: GameAudioEvents,
): void {
  if (!state.bossTriggered || state.bossIntroTimer > 0) {
    moveAndCollide(boss, state.tiles, dt, true, left, right);
    return;
  }

  const enraged = boss.hp <= boss.maxHp / 2;
  const center = boss.x + boss.w / 2;
  const floor = boss.y + boss.h;
  const minCenter = left + boss.w / 2;
  const maxCenter = right - boss.w / 2;
  const clampCenter = (x: number) => Math.max(minCenter, Math.min(maxCenter, x));
  boss.stateTimer -= dt;

  if (boss.state === 'patrol') {
    boss.facing = dxToPlayer >= 0 ? 1 : -1;
    boss.vx = Math.abs(dxToPlayer) > 92 ? boss.facing * 64 : 0;
    if (boss.stateTimer <= 0) {
      boss.state = 'telegraph';
      boss.vx = 0;
      if (boss.lavaAttack?.kind === 'rush') {
        const targetX = Math.max(minCenter + 48, Math.min(maxCenter - 48, center + dxToPlayer));
        const landings = [...new Set([-52, 0, 52].map((offset) => clampCenter(targetX + offset)))].map((x) => {
          const tx = Math.floor(x / TILE_SIZE);
          const row = state.tiles.findIndex((tiles, index) =>
            index >= Math.ceil((floor - 16) / TILE_SIZE) && isSolidTile(tiles[tx])
          );
          return { x, y: row >= 0 ? row * TILE_SIZE : floor };
        });
        boss.lavaAttack = { kind: 'embers', landings };
        boss.stateTimer = enraged ? 0.63 : 0.82;
      } else {
        const nearVents = state.updrafts
          .filter((zone) => zone.style === 'heat' && zone.x >= left && zone.x + zone.w <= right)
          .map((zone) => clampCenter(boss.facing > 0 ? zone.x + zone.w + 18 : zone.x - 18))
          .filter((x) => (x - center) * boss.facing > 45 && (x - center) * boss.facing <= 215);
        const stopX = nearVents.reduce((best, x) =>
          Math.abs(x - center) < Math.abs(best - center) ? x : best, center + boss.facing * 216
        );
        boss.lavaAttack = { kind: 'rush', laneY: floor - 13, stopX: clampCenter(stopX) };
        boss.stateTimer = enraged ? 0.51 : 0.69;
      }
      audio.lavaWindup = boss.lavaAttack.kind;
    }
  } else if (boss.state === 'telegraph' && boss.stateTimer <= 0 && boss.lavaAttack) {
    if (boss.lavaAttack.kind === 'rush') {
      boss.state = 'charge';
    } else {
      for (const target of boss.lavaAttack.landings) {
        state.projectiles.push({
          id: state.nextEntityId++,
          kind: 'magma_ball',
          sourceId: boss.id,
          x: target.x,
          y: target.y - 84,
          vx: 0,
          vy: 55,
          radius: 9,
          fromEnemy: true,
          damage: 2,
          life: 0.78,
          maxLife: 0.78,
          color: '#ff832e',
          deflected: false,
          pierceLeft: 0,
          bouncesLeft: 0,
          hitEnemyIds: [],
        });
      }
      boss.state = 'recover';
      boss.stateTimer = 1.48;
    }
  } else if ((boss.state === 'recover' || boss.state === 'staggered') && boss.stateTimer <= 0) {
    boss.state = 'patrol';
    boss.stateTimer = enraged ? 0.47 : 0.7;
  }

  const rush = boss.state === 'charge' && boss.lavaAttack?.kind === 'rush' ? boss.lavaAttack : null;
  if (rush) {
    const remaining = (rush.stopX - center) * boss.facing;
    boss.vx = boss.facing * Math.min(enraged ? 258 : 225, Math.max(0, remaining) / Math.max(dt, 0.001));
    if (Math.floor(state.elapsedTime * 30) % 3 === 0) {
      state.particles.push({
        x: boss.x + boss.w / 2,
        y: floor - 4,
        vx: -boss.facing * 76,
        vy: -22,
        size: 3,
        color: '#ff9a45',
        life: 0.28,
        maxLife: 0.28,
        gravity: 80,
        glow: true,
      });
    }
  }

  const motion = moveAndCollide(boss, state.tiles, dt, true, left, right);
  if (rush && (Math.abs(boss.x + boss.w / 2 - rush.stopX) <= 2 || motion.hitWallLeft || motion.hitWallRight)) {
    boss.state = 'recover';
    boss.stateTimer = 1.7;
    boss.vx = 0;
    state.shakeTimer = 0.17;
    state.shakeIntensity = 2.4;
    audio.bossSlam = true;
  }
}
