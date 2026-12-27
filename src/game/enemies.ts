import { damagePlayer, isBossKind } from './combat';
import { updateLavaLizard } from './lavaLizard';
import { crackWard } from './guardians';
import { hasGroundAhead, isOneWayTile, isSolidTile, moveAndCollide } from './physics';
import {
  EnemySpawn,
  EnemyState,
  GameAudioEvents,
  GameState,
  GRAVITY,
  LevelDefinition,
  Projectile,
  QueenSweep,
  TILE_SIZE,
  Vec2,
} from './types';

export function getBossArenaBounds(level: LevelDefinition): { left: number; right: number } {
  return {
    left: (level.bossArenaStartTileX ?? 0) * TILE_SIZE + 8,
    right: level.widthTiles * TILE_SIZE - 44,
  };
}

export function getQueenSweepBands(attack: QueenSweep): { y: number; radius: number }[] {
  const { floorY } = attack;
  return attack.lane === 'floor'
    ? [{ y: floorY - 16, radius: 15 }]
    : [{ y: floorY - 56, radius: 13 }, { y: floorY - 78, radius: 13 }];
}

export function createEnemy(id: number, spawn: EnemySpawn): EnemyState {
  const baseX = spawn.tileX * TILE_SIZE;
  const baseBottomY = (spawn.tileY + 1) * TILE_SIZE;

  const common = {
    id,
    facing: -1 as const,
    onGround: false,
    state: 'patrol' as const,
    animTime: Math.random() * 4,
    hitFlashTimer: 0,
    stunTimer: 0,
    squashTimer: 0,
    lastHitSwingId: -1,
    alive: true,
    phase: 1 as const,
    isElite: spawn.isElite,
    dropMushroom: spawn.dropMushroom,
    dropWeapon: spawn.dropWeapon,
  };

  switch (spawn.kind) {
    case 'slime_green':
      return {
        ...common,
        kind: 'slime_green',
        x: baseX,
        y: baseBottomY - 14,
        w: 16,
        h: 14,
        vx: -26,
        vy: 0,
        hp: 4,
        maxHp: 4,
        contactDamage: 1,
        scoreValue: 100,
        stateTimer: 1.0,
        homeX: baseX,
        homeY: baseBottomY - 14,
        patrolRadius: (spawn.patrolRadius ?? 4) * TILE_SIZE,
      };
    case 'slime_blue':
      return {
        ...common,
        kind: 'slime_blue',
        x: baseX,
        y: baseBottomY - 14,
        w: 16,
        h: 14,
        vx: -34,
        vy: 0,
        hp: 6,
        maxHp: 6,
        contactDamage: 2,
        scoreValue: 150,
        stateTimer: 0.85,
        homeX: baseX,
        homeY: baseBottomY - 14,
        patrolRadius: (spawn.patrolRadius ?? 5) * TILE_SIZE,
      };
    case 'lava_slime':
      return {
        ...common,
        kind: 'lava_slime',
        x: baseX,
        y: baseBottomY - 15,
        w: 17,
        h: 15,
        vx: -40,
        vy: 0,
        hp: 8,
        maxHp: 8,
        contactDamage: 2,
        scoreValue: 210,
        stateTimer: 0.72,
        homeX: baseX,
        homeY: baseBottomY - 15,
        patrolRadius: (spawn.patrolRadius ?? 5) * TILE_SIZE,
      };
    case 'crab':
      return {
        ...common,
        kind: 'crab',
        x: baseX,
        y: baseBottomY - 14,
        w: 18,
        h: 14,
        vx: -38,
        vy: 0,
        hp: 7,
        maxHp: 7,
        contactDamage: 2,
        scoreValue: 175,
        stateTimer: 1.05,
        homeX: baseX,
        homeY: baseBottomY - 14,
        patrolRadius: (spawn.patrolRadius ?? 5) * TILE_SIZE,
      };
    case 'beetle':
      return {
        ...common,
        kind: 'beetle',
        x: baseX,
        y: baseBottomY - 13,
        w: 18,
        h: 13,
        vx: -32,
        vy: 0,
        hp: 7,
        maxHp: 7,
        contactDamage: 2,
        scoreValue: 165,
        stateTimer: 1.2,
        homeX: baseX,
        homeY: baseBottomY - 13,
        patrolRadius: (spawn.patrolRadius ?? 5) * TILE_SIZE,
      };
    case 'crow':
      return {
        ...common,
        kind: 'crow',
        x: baseX,
        y: spawn.tileY * TILE_SIZE,
        w: 18,
        h: 14,
        vx: -40,
        vy: 0,
        hp: 5,
        maxHp: 5,
        contactDamage: 1,
        scoreValue: 145,
        stateTimer: 1.4,
        homeX: baseX,
        homeY: spawn.tileY * TILE_SIZE,
        patrolRadius: (spawn.patrolRadius ?? 6) * TILE_SIZE,
      };
    case 'shroomling':
      return {
        ...common,
        kind: 'shroomling',
        x: baseX,
        y: baseBottomY - 16,
        w: 16,
        h: 16,
        vx: -20,
        vy: 0,
        hp: 7,
        maxHp: 7,
        contactDamage: 1,
        scoreValue: 185,
        stateTimer: 1.65,
        homeX: baseX,
        homeY: baseBottomY - 16,
        patrolRadius: (spawn.patrolRadius ?? 4) * TILE_SIZE,
      };
    case 'rock_golem':
      return {
        ...common,
        kind: 'rock_golem',
        x: baseX,
        y: baseBottomY - 30,
        w: 30,
        h: 30,
        vx: 0,
        vy: 0,
        hp: 38,
        maxHp: 38,
        contactDamage: 2,
        scoreValue: 850,
        stateTimer: 1.0,
        homeX: baseX,
        homeY: baseBottomY - 30,
        patrolRadius: 96,
      };
    case 'boss_scarecrow':
      return {
        ...common,
        kind: 'boss_scarecrow',
        x: baseX,
        y: baseBottomY - 34,
        w: 30,
        h: 34,
        vx: 0,
        vy: 0,
        hp: 26,
        maxHp: 26,
        contactDamage: 2,
        scoreValue: 900,
        stateTimer: 0.9,
        homeX: baseX,
        homeY: baseBottomY - 34,
        patrolRadius: 180,
      };
    case 'boss_crab':
      return {
        ...common,
        ward: 1,
        kind: 'boss_crab',
        x: baseX,
        y: baseBottomY - 28,
        w: 36,
        h: 28,
        vx: 0,
        vy: 0,
        hp: 30,
        maxHp: 30,
        contactDamage: 2,
        scoreValue: 1050,
        stateTimer: 0.9,
        homeX: baseX,
        homeY: baseBottomY - 28,
        patrolRadius: 190,
      };
    case 'boss_mushroom':
      return {
        ...common,
        ward: 2,
        kind: 'boss_mushroom',
        x: baseX,
        y: spawn.tileY * TILE_SIZE,
        w: 32,
        h: 32,
        vx: 0,
        vy: 0,
        hp: 38,
        maxHp: 38,
        contactDamage: 2,
        scoreValue: 1150,
        stateTimer: 1.0,
        homeX: baseX,
        homeY: spawn.tileY * TILE_SIZE,
        patrolRadius: 190,
      };
    case 'boss_lava_lizard':
      return {
        ...common,
        kind: 'boss_lava_lizard',
        x: baseX,
        y: baseBottomY - 26,
        w: 38,
        h: 26,
        vx: 0,
        vy: 0,
        hp: 42,
        maxHp: 42,
        contactDamage: 2,
        scoreValue: 1300,
        stateTimer: 0.85,
        homeX: baseX,
        homeY: baseBottomY - 26,
        patrolRadius: 200,
      };
    case 'boss_slime':
      return {
        ...common,
        ward: 2,
        kind: 'boss_slime',
        x: baseX,
        y: baseBottomY - 34,
        w: 40,
        h: 34,
        vx: 0,
        vy: 0,
        hp: 26,
        maxHp: 26,
        contactDamage: 2,
        scoreValue: 2200,
        stateTimer: 0.9,
        homeX: baseX,
        homeY: baseBottomY - 34,
        patrolRadius: 210,
      };
  }
}

export function updateEnemies(
  state: GameState,
  dt: number,
  audio: GameAudioEvents
): void {
  const { player, level } = state;
  const arena = getBossArenaBounds(level);
  const arenaMinX = state.bossTriggered && level.bossArenaStartTileX ? arena.left : 0;
  const arenaMaxX = arena.right;

  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;

    enemy.animTime += dt;
    if (enemy.hitFlashTimer > 0) enemy.hitFlashTimer = Math.max(0, enemy.hitFlashTimer - dt);
    if (enemy.squashTimer > 0) enemy.squashTimer = Math.max(0, enemy.squashTimer - dt);

    // Hammer Stun freeze!
    if (enemy.stunTimer > 0) {
      enemy.stunTimer = Math.max(0, enemy.stunTimer - dt);
      enemy.vx *= Math.max(0, 1 - dt * 10);
      moveAndCollide(enemy, state.tiles, dt, enemy.kind !== 'crow', 0, level.widthTiles * TILE_SIZE);
      continue;
    }

    const dxToPlayer = player.x + player.w * 0.5 - (enemy.x + enemy.w * 0.5);
    const dyToPlayer = player.y + player.h * 0.5 - (enemy.y + enemy.h * 0.5);
    const distToPlayer = Math.hypot(dxToPlayer, dyToPlayer);

    if (!isBossKind(enemy.kind) && distToPlayer > 440) {
      continue;
    }

    switch (enemy.kind) {
      case 'slime_green':
      case 'slime_blue':
      case 'lava_slime': {
        const isLava = enemy.kind === 'lava_slime';
        const isBlue = enemy.kind === 'slime_blue';
        enemy.stateTimer -= dt;
        if (enemy.onGround) {
          enemy.vx *= Math.max(0, 1 - dt * 9);
          if (enemy.state === 'patrol' && enemy.stateTimer <= 0) {
            if (distToPlayer < 170) {
              enemy.facing = dxToPlayer >= 0 ? 1 : -1;
            } else if (Math.abs(enemy.x - enemy.homeX) > enemy.patrolRadius) {
              enemy.facing = enemy.x > enemy.homeX ? -1 : 1;
            } else if (!hasGroundAhead(state.tiles, enemy.x, enemy.y, enemy.w, enemy.h, enemy.facing)) {
              enemy.facing = enemy.facing > 0 ? -1 : 1;
            }
            enemy.state = 'telegraph';
            enemy.stateTimer = isLava ? 0.24 : isBlue ? 0.28 : 0.36;
          } else if (enemy.state === 'telegraph' && enemy.stateTimer <= 0) {
            enemy.state = 'jump';
            enemy.vx = enemy.facing * (isLava ? 108 : isBlue ? 94 : 74);
            enemy.vy = isLava ? -230 : isBlue ? -215 : -185;
            enemy.onGround = false;
            if (isLava) {
              state.particles.push({
                x: enemy.x + 8,
                y: enemy.y + 12,
                vx: (Math.random() - 0.5) * 45,
                vy: -35,
                size: 2,
                color: '#ff9633',
                life: 0.35,
                maxLife: 0.35,
                gravity: 60,
                glow: true,
              });
            }
          } else if (enemy.state === 'jump') {
            enemy.state = 'patrol';
            enemy.stateTimer = isLava ? 0.62 : isBlue ? 0.72 : 1.0;
          }
        }
        const res = moveAndCollide(enemy, state.tiles, dt, true);
        if (res.hitWallLeft) enemy.facing = 1;
        if (res.hitWallRight) enemy.facing = -1;
        if (res.inWater || (res.inLava && !isLava)) {
          enemy.vy = -180;
          enemy.vx = -enemy.facing * 50;
        }
        break;
      }

      case 'beetle':
      case 'crab': {
        const isCrab = enemy.kind === 'crab';
        enemy.stateTimer -= dt;
        if (enemy.state === 'patrol') {
          const speed = isCrab ? 42 : 34;
          enemy.vx += (enemy.facing * speed - enemy.vx) * Math.min(1, dt * 8);
          if (
            enemy.onGround &&
            (!hasGroundAhead(state.tiles, enemy.x, enemy.y, enemy.w, enemy.h, enemy.facing) ||
              Math.abs(enemy.x - enemy.homeX) > enemy.patrolRadius)
          ) {
            enemy.facing = enemy.facing > 0 ? -1 : 1;
            enemy.vx = enemy.facing * speed;
          }
          if (Math.abs(dyToPlayer) < 30 && Math.abs(dxToPlayer) < 140 && enemy.stateTimer <= 0) {
            enemy.facing = dxToPlayer >= 0 ? 1 : -1;
            enemy.state = 'telegraph';
            enemy.stateTimer = isCrab ? 0.36 : 0.44;
            enemy.vx = 0;
          }
        } else if (enemy.state === 'telegraph') {
          enemy.vx *= Math.max(0, 1 - dt * 12);
          if (enemy.stateTimer <= 0) {
            enemy.state = 'charge';
            enemy.stateTimer = 0.62;
            enemy.vx = enemy.facing * (isCrab ? 138 : 124);
            if (isCrab && enemy.onGround) {
              enemy.vy = -120; // Snappy sideways crab leap!
              enemy.onGround = false;
            }
          }
        } else if (enemy.state === 'charge') {
          enemy.vx = enemy.facing * (isCrab ? 138 : 124);
          if (
            enemy.stateTimer <= 0 ||
            (enemy.onGround && !hasGroundAhead(state.tiles, enemy.x, enemy.y, enemy.w, enemy.h, enemy.facing))
          ) {
            enemy.state = 'recover';
            enemy.stateTimer = 0.72;
            enemy.vx = 0;
          }
        } else {
          enemy.vx *= Math.max(0, 1 - dt * 10);
          if (enemy.stateTimer <= 0) {
            enemy.state = 'patrol';
            enemy.stateTimer = 1.05;
          }
        }
        const res = moveAndCollide(enemy, state.tiles, dt, true);
        if (res.hitWallLeft) {
          enemy.facing = 1;
          if (enemy.state === 'charge') {
            enemy.state = 'recover';
            enemy.stateTimer = 0.6;
          }
        }
        if (res.hitWallRight) {
          enemy.facing = -1;
          if (enemy.state === 'charge') {
            enemy.state = 'recover';
            enemy.stateTimer = 0.6;
          }
        }
        break;
      }

      case 'crow': {
        enemy.stateTimer -= dt;
        if (enemy.state === 'patrol') {
          const targetVx = enemy.facing * 46;
          enemy.vx += (targetVx - enemy.vx) * Math.min(1, dt * 5);
          const hoverY = enemy.homeY + Math.sin(enemy.animTime * 3.4) * 11;
          enemy.vy = (hoverY - enemy.y) * 4.5;
          if (enemy.x > enemy.homeX + enemy.patrolRadius) enemy.facing = -1;
          if (enemy.x < enemy.homeX - enemy.patrolRadius) enemy.facing = 1;

          if (distToPlayer < 170 && dyToPlayer > -10 && enemy.stateTimer <= 0) {
            enemy.facing = dxToPlayer >= 0 ? 1 : -1;
            enemy.state = 'telegraph';
            enemy.stateTimer = 0.32;
            enemy.vx *= 0.2;
            enemy.vy = -24;
          }
        } else if (enemy.state === 'telegraph') {
          enemy.vy = -12;
          if (enemy.stateTimer <= 0) {
            enemy.state = 'charge';
            enemy.stateTimer = 0.72;
            const norm = Math.hypot(dxToPlayer, dyToPlayer) || 1;
            enemy.vx = (dxToPlayer / norm) * 122;
            enemy.vy = Math.min(100, Math.max(20, (dyToPlayer / norm) * 122));
          }
        } else if (enemy.state === 'charge') {
          if (enemy.stateTimer <= 0 || enemy.y > enemy.homeY + 68) {
            enemy.state = 'recover';
            enemy.stateTimer = 0.9;
          }
        } else {
          enemy.vx += (enemy.facing * 35 - enemy.vx) * Math.min(1, dt * 4);
          enemy.vy = (enemy.homeY - enemy.y) * 3.2;
          if (enemy.stateTimer <= 0) {
            enemy.state = 'patrol';
            enemy.stateTimer = 1.4;
          }
        }
        const res = moveAndCollide(enemy, state.tiles, dt, false);
        if (res.hitWallLeft) enemy.facing = 1;
        if (res.hitWallRight) enemy.facing = -1;
        break;
      }

      case 'shroomling': {
        enemy.stateTimer -= dt;
        if (enemy.state === 'patrol') {
          if (distToPlayer < 210) {
            enemy.facing = dxToPlayer >= 0 ? 1 : -1;
            enemy.vx *= Math.max(0, 1 - dt * 8);
            if (enemy.stateTimer <= 0) {
              enemy.state = 'telegraph';
              enemy.stateTimer = 0.45;
            }
          } else {
            enemy.vx += (enemy.facing * 22 - enemy.vx) * Math.min(1, dt * 6);
            if (
              enemy.onGround &&
              (!hasGroundAhead(state.tiles, enemy.x, enemy.y, enemy.w, enemy.h, enemy.facing) ||
                Math.abs(enemy.x - enemy.homeX) > enemy.patrolRadius)
            ) {
              enemy.facing = enemy.facing > 0 ? -1 : 1;
            }
          }
        } else if (enemy.state === 'telegraph') {
          enemy.vx *= Math.max(0, 1 - dt * 10);
          if (enemy.stateTimer <= 0) {
            const dir: 1 | -1 = dxToPlayer >= 0 ? 1 : -1;
            enemy.facing = dir;
            state.projectiles.push({
              id: state.nextEntityId++,
              kind: 'spore',
              sourceId: enemy.id,
              x: enemy.x + enemy.w * 0.5 + dir * 7,
              y: enemy.y + 6,
              vx: dir * 86,
              vy: -14,
              radius: 4,
              fromEnemy: true,
              damage: 1,
              life: 2.6,
              maxLife: 2.6,
              color: '#c77dff',
              deflected: false,
              pierceLeft: 0,
              bouncesLeft: 0,
              hitEnemyIds: [],
            });
            enemy.state = 'recover';
            enemy.stateTimer = 1.8;
          }
        } else {
          enemy.vx *= Math.max(0, 1 - dt * 8);
          if (enemy.stateTimer <= 0) {
            enemy.state = 'patrol';
            enemy.stateTimer = 0.7;
          }
        }
        const res = moveAndCollide(enemy, state.tiles, dt, true);
        if (res.hitWallLeft) enemy.facing = 1;
        if (res.hitWallRight) enemy.facing = -1;
        break;
      }

      case 'rock_golem': {
        updateRockGolem(state, enemy, dxToPlayer, dt, arenaMinX, arenaMaxX, audio);
        break;
      }

      case 'boss_scarecrow': {
        updateScarecrow(state, enemy, dxToPlayer, dt, arenaMinX, arenaMaxX, audio);
        break;
      }

      case 'boss_crab': {
        updateCrabCaptain(state, enemy, dxToPlayer, dt, arenaMinX, arenaMaxX, audio);
        break;
      }

      case 'boss_mushroom': {
        updateMushroomQueen(state, enemy, dt, arenaMinX, arenaMaxX, audio);
        break;
      }

      case 'boss_lava_lizard': {
        updateLavaLizard(state, enemy, dxToPlayer, dt, arenaMinX, arenaMaxX, audio);
        break;
      }

      case 'boss_slime': {
        if (!state.bossTriggered) {
          moveAndCollide(enemy, state.tiles, dt, true, arenaMinX, arenaMaxX);
          break;
        }
        updateThreePhaseBoss(state, enemy, dxToPlayer, dt, arenaMinX, arenaMaxX, audio);
        break;
      }
    }
  }
}

function updateRockGolem(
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
  const center = boss.x + boss.w / 2;
  const enraged = boss.hp <= boss.maxHp / 2;
  boss.stateTimer -= dt;
  if (boss.state === 'patrol') {
    boss.facing = dxToPlayer >= 0 ? 1 : -1;
    boss.vx = Math.abs(dxToPlayer) > 66 ? boss.facing * 70 : 0;
    if (boss.stateTimer <= 0) {
      boss.state = 'telegraph';
      boss.vx = 0;
      if (boss.golemAttack?.kind === 'slam') {
        boss.golemAttack = { kind: 'boulder', laneY: boss.y + boss.h - 13 };
        boss.stateTimer = enraged ? 0.55 : 0.72;
      } else {
        const minCenter = left + boss.w / 2;
        const maxCenter = right - boss.w / 2;
        const reach = Math.max(-120, Math.min(120, dxToPlayer));
        const targetX = Math.max(minCenter, Math.min(maxCenter, center + reach));
        const floorY = boss.y + boss.h;
        const seam = state.level.props.find((prop) =>
          prop.kind === 'crystal_seam' && Math.abs(prop.x + 8 - targetX) <= 32 && Math.abs(prop.y - floorY) <= TILE_SIZE
        );
        const firstReachableRow = Math.max(0, Math.ceil((floorY - 24) / TILE_SIZE));
        const impactX = seam ? seam.x + 8 : targetX;
        const targetAt = (x: number) => {
          const tx = Math.floor(x / TILE_SIZE);
          const row = state.tiles.findIndex((tiles, index) => index >= firstReachableRow && isSolidTile(tiles[tx]));
          return { x, y: row >= 0 ? row * TILE_SIZE : floorY };
        };
        const impact = targetAt(impactX);
        // The seam absorbs the impact. Away from it, the ceiling sheds shards.
        const drops = seam ? [] : [-54, 54].map((offset) => impactX + offset)
          .filter((x) => x >= minCenter && x <= maxCenter)
          .map(targetAt);
        boss.golemAttack = { kind: 'slam', impact, drops, onSeam: Boolean(seam) };
        boss.stateTimer = enraged ? 0.68 : 0.86;
      }
      audio.golemWindup = boss.golemAttack.kind;
    }
  } else if (boss.state === 'telegraph' && boss.stateTimer <= 0 && boss.golemAttack) {
    if (boss.golemAttack.kind === 'slam') {
      const launchSpeed = 246;
      boss.vx = (boss.golemAttack.impact.x - center) / (2 * launchSpeed / GRAVITY - dt);
      boss.vy = -launchSpeed;
      boss.onGround = false;
      boss.state = 'jump';
    } else {
      const speed = enraged ? 216 : 178;
      const lifetime = (right - left) / speed + 0.18;
      state.projectiles.push({
        id: state.nextEntityId++,
        kind: 'boulder',
        sourceId: boss.id,
        x: center + boss.facing * 22,
        y: boss.golemAttack.laneY,
        vx: boss.facing * speed,
        vy: 0,
        radius: 12,
        fromEnemy: true,
        damage: 3,
        life: lifetime,
        maxLife: lifetime,
        color: '#73c9d8',
        deflected: false,
        pierceLeft: 0,
        bouncesLeft: 0,
        hitEnemyIds: [],
      });
      boss.state = 'recover';
      boss.stateTimer = 0.74;
    }
  } else if ((boss.state === 'recover' || boss.state === 'staggered') && boss.stateTimer <= 0) {
    boss.state = 'patrol';
    boss.stateTimer = enraged ? 0.62 : 0.82;
  }

  const motion = moveAndCollide(boss, state.tiles, dt, true, left, right);
  const attack = boss.golemAttack;
  if (boss.state !== 'jump' || !motion.landed || attack?.kind !== 'slam') return;
  const landingX = boss.x + boss.w / 2;
  const landingY = boss.y + boss.h;
  const brokeSeam = attack.onSeam &&
    Math.abs(attack.impact.x - landingX) <= 20 && Math.abs(attack.impact.y - landingY) <= 8;
  boss.state = brokeSeam ? 'staggered' : 'recover';
  boss.stateTimer = brokeSeam ? 2.1 : 0.86;
  boss.vx = 0;
  audio.bossSlam = true;
  audio.golemSeam = brokeSeam;
  state.shakeTimer = 0.25;
  state.shakeIntensity = brokeSeam ? 4.7 : 3.8;
  const { player } = state;
  const feet = player.y + player.h;
  if (Math.abs(player.x + player.w / 2 - landingX) <= 32 && feet >= landingY - 22 && player.y < landingY) {
    damagePlayer(state, 3, landingX, audio, { sourceId: boss.id });
  }
  for (const target of attack.drops) {
    state.projectiles.push({
      id: state.nextEntityId++,
      kind: 'stalactite',
      sourceId: boss.id,
      x: target.x,
      y: target.y - 82,
      vx: 0,
      vy: 196,
      radius: 8,
      fromEnemy: true,
      damage: 2,
      life: 0.56,
      maxLife: 0.56,
      color: '#9bf5ff',
      deflected: false,
      pierceLeft: 0,
      bouncesLeft: 0,
      hitEnemyIds: [],
    });
  }
  if (brokeSeam) {
    for (let i = 0; i < 16; i++) {
      state.particles.push({
        x: landingX,
        y: landingY - 2,
        vx: (i - 7.5) * 18,
        vy: -40 - (i % 4) * 24,
        size: 2 + i % 3,
        color: i % 2 ? '#c8fbff' : '#ffd989',
        gravity: 238,
        life: 0.55,
        maxLife: 0.55,
        glow: true,
      });
    }
  }
}

function updateScarecrow(
  state: GameState,
  boss: EnemyState,
  dxToPlayer: number,
  dt: number,
  arenaMinX: number,
  arenaMaxX: number,
  audio: GameAudioEvents
): void {
  if (!state.bossTriggered || state.bossIntroTimer > 0) {
    moveAndCollide(boss, state.tiles, dt, true, arenaMinX, arenaMaxX);
    return;
  }

  const enraged = boss.hp <= boss.maxHp / 2;
  boss.stateTimer -= dt;
  if (boss.state === 'patrol' && boss.stateTimer <= 0) {
    boss.facing = dxToPlayer >= 0 ? 1 : -1;
    boss.vx = 0;
    boss.state = 'telegraph';
    if (boss.scarecrowAttack?.kind === 'charge') {
      const center = Math.max(arenaMinX + 52, Math.min(
        arenaMaxX - 52, state.player.x + state.player.w / 2
      ));
      const landings = [-42, 0, 42].map((offset) => {
        const x = center + offset;
        const tileX = Math.floor(x / TILE_SIZE);
        const row = state.tiles.findIndex((tiles) => isSolidTile(tiles[tileX]));
        return { x, y: row * TILE_SIZE };
      }).filter((target) => target.y >= 0);
      boss.scarecrowAttack = { kind: 'toss', landings };
      boss.stateTimer = enraged ? 0.58 : 0.76;
    } else {
      boss.scarecrowAttack = { kind: 'charge' };
      boss.stateTimer = enraged ? 0.46 : 0.62;
    }
    audio.scarecrowWindup = boss.scarecrowAttack.kind;
  } else if (boss.state === 'telegraph' && boss.stateTimer <= 0) {
    if (boss.scarecrowAttack?.kind === 'toss') {
      for (const target of boss.scarecrowAttack.landings) {
        state.projectiles.push({
          id: state.nextEntityId++,
          kind: 'enemy_pumpkin',
          sourceId: boss.id,
          x: target.x,
          y: target.y - 56,
          vx: 0,
          vy: 40,
          radius: 7,
          fromEnemy: true,
          damage: 2,
          life: 1,
          maxLife: 1,
          color: '#ff8a2b',
          deflected: false,
          pierceLeft: 0,
          bouncesLeft: 0,
          hitEnemyIds: [],
        });
      }
      boss.state = 'recover';
      boss.stateTimer = 1.3;
    } else {
      boss.state = 'charge';
      boss.stateTimer = 0.76;
      boss.vx = boss.facing * (enraged ? 235 : 205);
    }
  } else if (boss.state === 'recover') {
    boss.vx *= Math.max(0, 1 - dt * 13);
    if (boss.stateTimer <= 0) {
      boss.state = 'patrol';
      boss.stateTimer = enraged ? 0.44 : 0.66;
      boss.vx = 0;
    }
  }

  const contact = moveAndCollide(boss, state.tiles, dt, true, arenaMinX, arenaMaxX);
  const reachedEdge = boss.x <= arenaMinX || boss.x + boss.w >= arenaMaxX;
  if (boss.state === 'charge' && (boss.stateTimer <= 0 || reachedEdge || contact.hitWallLeft || contact.hitWallRight)) {
    boss.state = 'recover';
    boss.stateTimer = 1.22;
    boss.vx = 0;
    audio.bossSlam = true;
    state.shakeTimer = 0.14;
    state.shakeIntensity = 2.4;
  }
}

function updateCrabCaptain(
  state: GameState,
  boss: EnemyState,
  dxToPlayer: number,
  dt: number,
  left: number,
  right: number,
  audio: GameAudioEvents
): void {
  if (!state.bossTriggered || state.bossIntroTimer > 0) {
    moveAndCollide(boss, state.tiles, dt, true, left, right);
    return;
  }

  const enraged = boss.hp <= boss.maxHp / 2;
  const centerX = boss.x + boss.w / 2;
  boss.stateTimer -= dt;
  if (boss.state === 'patrol') {
    boss.facing = dxToPlayer >= 0 ? 1 : -1;
    boss.vx = Math.abs(dxToPlayer) > 92 ? boss.facing * 64 : 0;
    if (boss.stateTimer <= 0) {
      if (boss.captainAttack?.kind === 'slam') {
        boss.captainAttack = { kind: 'charge' };
        boss.stateTimer = enraged ? 0.46 : 0.58;
      } else {
        // Commit to this landing before displaying the marker.
        const travel = Math.max(-93, Math.min(93, dxToPlayer));
        const landingX = Math.max(left + boss.w / 2, Math.min(right - boss.w / 2, centerX + travel));
        const tileX = Math.floor(landingX / TILE_SIZE);
        const firstReachableRow = Math.ceil((boss.y + boss.h - 30) / TILE_SIZE);
        const row = state.tiles.findIndex((tiles, index) =>
          index >= firstReachableRow && (isSolidTile(tiles[tileX]) || isOneWayTile(tiles[tileX]))
        );
        boss.captainAttack = { kind: 'slam', landingX, landingY: row === -1 ? undefined : row * TILE_SIZE };
        boss.stateTimer = enraged ? 0.58 : 0.72;
      }
      boss.state = 'telegraph';
      boss.vx = 0;
      audio.captainWindup = boss.captainAttack.kind;
    }
  } else if (boss.state === 'telegraph' && boss.stateTimer <= 0) {
    if (boss.captainAttack?.kind === 'slam') {
      const leapSpeed = 238;
      boss.state = 'jump';
      boss.vx = (boss.captainAttack.landingX - centerX) / (2 * leapSpeed / GRAVITY - dt);
      boss.vy = -leapSpeed;
      boss.onGround = false;
    } else {
      boss.state = 'charge';
      boss.stateTimer = 0.69;
      boss.vx = boss.facing * (enraged ? 232 : 194);
    }
  } else if ((boss.state === 'recover' || boss.state === 'staggered') && boss.stateTimer <= 0) {
    boss.state = 'patrol';
    boss.stateTimer = enraged ? 0.46 : 0.62;
  }

  const motion = moveAndCollide(boss, state.tiles, dt, true, left, right);
  if (boss.state === 'charge' && (boss.stateTimer <= 0 || motion.hitWallLeft || motion.hitWallRight)) {
    boss.state = 'recover';
    boss.stateTimer = 0.9;
    boss.vx = 0;
  } else if (boss.state === 'jump' && motion.landed) {
    boss.state = 'wave_windup';
    boss.stateTimer = 0.34;
    boss.vx = 0;
    state.shakeTimer = Math.max(state.shakeTimer, 0.22);
    state.shakeIntensity = Math.max(state.shakeIntensity, 3.2);
    audio.bossSlam = true;
    for (let i = 0; i < 12; i++) {
      state.particles.push({
        x: boss.x + boss.w / 2,
        y: boss.y + boss.h - 2,
        vx: (i - 5.5) * 23,
        vy: -33 - (i % 4) * 22,
        size: i % 3 + 1,
        color: i % 2 === 0 ? '#defdff' : '#60d4ee',
        life: 0.45,
        maxLife: 0.45,
        gravity: 245,
      });
    }
  } else if (boss.state === 'wave_windup' && boss.stateTimer <= 0) {
    crackWard(state, boss, audio);
    boss.state = 'recover';
    boss.stateTimer = 1.2;
    for (const direction of [-1, 1] as const) {
      state.projectiles.push({
        id: state.nextEntityId++,
        kind: 'sea_wave',
        sourceId: boss.id,
        x: boss.x + boss.w / 2 + direction * 24,
        y: boss.y + boss.h - 10,
        vx: direction * (enraged ? 162 : 135),
        vy: 0,
        radius: 9,
        fromEnemy: true,
        damage: 2,
        life: 2.6,
        maxLife: 2.6,
        color: '#83e8fc',
        deflected: false,
        pierceLeft: 0,
        bouncesLeft: 0,
        hitEnemyIds: [],
      });
    }
  }
}

function updateMushroomQueen(
  state: GameState,
  boss: EnemyState,
  dt: number,
  left: number,
  right: number,
  audio: GameAudioEvents
): void {
  if (!state.bossTriggered || state.bossIntroTimer > 0) return;
  const enraged = boss.hp <= boss.maxHp / 2;
  const center = (left + right) / 2;
  const homeTile = Math.floor((boss.homeX + boss.w / 2) / TILE_SIZE);
  const firstRow = Math.floor((boss.homeY + boss.h) / TILE_SIZE);
  const floorRow = state.tiles.findIndex((row, index) => index >= firstRow && isSolidTile(row[homeTile]));
  const floorY = (floorRow === -1 ? state.level.heightTiles - 1 : floorRow) * TILE_SIZE;
  boss.facing = state.player.x + state.player.w / 2 >= boss.x + boss.w / 2 ? 1 : -1;
  boss.stateTimer -= dt;

  if (boss.state === 'patrol' || boss.state === 'hover_cast') {
    const prepareX = center - (boss.queenSweep?.direction ?? 1) * 54 - boss.w / 2;
    boss.vx = (prepareX - boss.x) * 2.5;
    boss.vy = (floorY - 128 - boss.y) * 4;
    if (boss.stateTimer <= 0) {
      const lane = boss.queenSweep?.lane === 'floor' ? 'canopy' : 'floor';
      const direction = lane === 'floor' ? 1 : -1;
      const returnX = Math.max(left + boss.w / 2, Math.min(right - boss.w / 2, center - direction * 36));
      const returnY = floorY - (lane === 'floor' ? 70 : 37);
      boss.queenSweep = { lane, direction, floorY, returnX, returnY };
      boss.state = 'telegraph';
      boss.stateTimer = enraged ? 0.78 : 0.98;
      boss.vx = 0;
      boss.vy = 0;
      audio.queenWindup = lane;
    }
  } else if (boss.state === 'telegraph' && boss.stateTimer <= 0 && boss.queenSweep) {
    crackWard(state, boss, audio);
    const attack = boss.queenSweep;
    const speed = enraged ? 260 : 224;
    const life = (right - left) / speed + 0.22;
    for (const band of getQueenSweepBands(attack)) {
      state.projectiles.push({
        id: state.nextEntityId++,
        kind: 'spore_current',
        sourceId: boss.id,
        x: attack.direction > 0 ? left : right,
        y: band.y,
        vx: attack.direction * speed,
        vy: 0,
        radius: band.radius,
        fromEnemy: true,
        damage: 2,
        life,
        maxLife: life,
        color: attack.lane === 'floor' ? '#71dcae' : '#bf97fa',
        deflected: false,
        pierceLeft: 0,
        bouncesLeft: 0,
        hitEnemyIds: [],
      });
    }

    const { returnY } = attack;
    for (const point of [{ x: boss.x + boss.w / 2, y: boss.y }, { x: attack.returnX, y: returnY }]) {
      for (let i = 0; i < 10; i++) {
        const angle = i * Math.PI / 5;
        state.particles.push({
          x: point.x,
          y: point.y + boss.h / 2,
          vx: Math.cos(angle) * 73,
          vy: Math.sin(angle) * 59,
          size: i % 2 + 2,
          color: i % 2 === 0 ? '#9ffad1' : '#ddbbff',
          life: 0.55,
          maxLife: 0.55,
          gravity: 0,
          glow: true,
        });
      }
    }
    boss.x = attack.returnX - boss.w / 2;
    boss.y = returnY;
    boss.vx = 0;
    boss.vy = 0;
    boss.state = 'recover';
    boss.stateTimer = attack.lane === 'floor' ? 1.42 : 1.58;
    audio.queenBlink = true;
  } else if (boss.state === 'recover' && boss.stateTimer <= 0) {
    boss.state = 'hover_cast';
    boss.stateTimer = enraged ? 0.65 : 0.86;
  }

  moveAndCollide(boss, state.tiles, dt, false, left, right);
}

const SLIME_CHARGE_SPEED = 205;
const SLIME_CHARGE_DURATION = 0.75;
const SLIME_IMPACT_RADIUS = 26;

function updateThreePhaseBoss(
  state: GameState,
  boss: EnemyState,
  dxToPlayer: number,
  dt: number,
  left: number,
  right: number,
  audio: GameAudioEvents
): void {
  if (state.bossIntroTimer > 0) return;
  boss.stateTimer -= dt;
  if (boss.phase === 3) {
    updateCrownedSlime(state, boss, dxToPlayer, dt, left, right, audio);
    return;
  }

  const violet = boss.phase === 2;
  const attack = boss.finalAttack;
  if (boss.state === 'patrol') {
    boss.facing = dxToPlayer < 0 ? -1 : 1;
    boss.vx = Math.abs(dxToPlayer) > 112 ? boss.facing * (violet ? 104 : 91) : 0;
    if (boss.onGround && boss.stateTimer <= 0 && Math.abs(dxToPlayer) <= 166) {
      if (!violet && attack?.kind !== 'charge') {
        boss.finalAttack = { kind: 'charge', laneY: boss.y + boss.h };
        boss.stateTimer = 0.68;
      } else {
        boss.finalAttack = { kind: 'slam', landing: getSlimeLanding(state, boss, dxToPlayer, violet ? 154 : 132, left, right) };
        boss.stateTimer = violet ? 0.74 : 0.82;
      }
      boss.state = 'telegraph';
      boss.vx = 0;
      audio.finalWindup = boss.finalAttack.kind;
    }
  } else if (boss.state === 'telegraph' && boss.stateTimer <= 0) {
    if (attack?.kind === 'slam') {
      boss.state = 'jump';
      boss.stateTimer = 0.26;
      boss.onGround = false;
      boss.vy = violet ? -292 : -268;
    } else if (attack?.kind === 'charge') {
      boss.state = 'charge';
      boss.stateTimer = SLIME_CHARGE_DURATION;
      boss.vx = boss.facing * SLIME_CHARGE_SPEED;
    }
  } else if (boss.state === 'recover' && boss.stateTimer <= 0) {
    boss.state = 'patrol';
    boss.stateTimer = violet ? 0.5 : 0.57;
  }

  if (boss.state === 'jump' && attack?.kind === 'slam') {
    boss.vx = velocityToward(attack.landing.x - boss.x - boss.w / 2, 258, dt);
    if (violet && boss.vy >= -22 && boss.stateTimer <= 0) {
      boss.stateTimer = Number.POSITIVE_INFINITY;
      for (const vx of [-88, 0, 88]) {
        spawnSlimeProjectile(state, boss.id, {
          kind: 'spore',
          x: boss.x + boss.w / 2,
          y: boss.y + boss.h - 3,
          vx,
          vy: 82,
          radius: 5,
          damage: 1,
          life: 1.65,
          color: '#c978ff',
        });
      }
    }
  }

  const move = moveAndCollide(boss, state.tiles, dt, true, left, right);
  if (boss.state === 'charge' && (boss.stateTimer <= 0 || move.hitWallLeft || move.hitWallRight)) {
    crackWard(state, boss, audio);
    boss.state = 'recover';
    boss.stateTimer = 1.05;
    boss.vx = 0;
  } else if (boss.state === 'jump' && move.landed) {
    resolveSlimeImpact(state, boss, audio);
  }
}

function updateCrownedSlime(
  state: GameState,
  boss: EnemyState,
  dxToPlayer: number,
  dt: number,
  left: number,
  right: number,
  audio: GameAudioEvents
): void {
  const { player } = state;
  const attack = boss.finalAttack;
  const centerX = boss.x + boss.w / 2;
  const floorY = boss.homeY + boss.h;
  if (boss.state === 'hover_cast' || boss.state === 'patrol') {
    const side = player.x < (left + right) * 0.5 ? 1 : -1;
    const targetX = player.x + player.w / 2 + side * 112;
    boss.vx = Math.max(-152, Math.min(152, (targetX - centerX) * 3.1));
    boss.vy = (floorY - 126 + Math.sin(boss.animTime * 2.8) * 8 - boss.y) * 4.2;
    boss.facing = dxToPlayer < 0 ? -1 : 1;
    if (boss.stateTimer <= 0) {
      boss.finalAttack = attack?.kind === 'stars'
        ? { kind: 'dive', landing: getSlimeLanding(state, boss, dxToPlayer, 210, left, right) }
        : { kind: 'stars', center: { x: player.x + player.w / 2, y: player.y + player.h / 2 } };
      boss.state = 'telegraph';
      boss.stateTimer = boss.finalAttack.kind === 'dive' ? 0.88 : 0.66;
      boss.vx = 0;
      boss.vy = 0;
      audio.finalWindup = boss.finalAttack.kind;
    }
  } else if (boss.state === 'telegraph' && attack?.kind === 'stars') {
    if (boss.stateTimer <= 0) {
      crackWard(state, boss, audio);
      const cy = boss.y + boss.h / 2;
      const baseAngle = Math.atan2(attack.center.y - cy, attack.center.x - centerX);
      for (let index = -2; index <= 2; index++) {
        const angle = baseAngle + index * 0.2;
        spawnSlimeProjectile(state, boss.id, {
          kind: 'boss_star',
          x: centerX,
          y: cy,
          vx: Math.cos(angle) * 148,
          vy: Math.sin(angle) * 148,
          radius: 6,
          damage: 1,
          life: 2.5,
          color: index % 2 === 0 ? '#ffd859' : '#e08aff',
        });
      }
      boss.state = 'hover_cast';
      boss.stateTimer = 0.58;
    }
  } else if (boss.state === 'telegraph' && attack?.kind === 'dive') {
    boss.vx = velocityToward(attack.landing.x - centerX, 370, dt);
    boss.vy = (attack.landing.y - 158 - boss.y) * 6;
    if (boss.stateTimer <= 0) {
      boss.x = attack.landing.x - boss.w / 2;
      boss.vx = 0;
      boss.vy = 302;
      boss.onGround = false;
      boss.state = 'jump';
    }
  } else if (boss.state === 'recover' && boss.stateTimer <= 0) {
    boss.state = 'hover_cast';
    boss.stateTimer = 0.85;
  }

  if (boss.state === 'jump') {
    // The descending dive passes through the arena's one-way shelves.
    const move = moveAndCollide(boss, state.tiles, dt, true, left, right, [], true);
    if (move.landed) resolveSlimeImpact(state, boss, audio);
    return;
  }

  moveAndCollide(boss, state.tiles, dt, false, left, right);
}

function velocityToward(distance: number, speedLimit: number, dt: number): number {
  return dt > 0 ? Math.max(-speedLimit, Math.min(speedLimit, distance / dt)) : 0;
}

function getSlimeLanding(
  state: GameState,
  boss: EnemyState,
  dxToPlayer: number,
  reach: number,
  left: number,
  right: number
): Vec2 {
  const centerX = boss.x + boss.w / 2;
  const offset = Math.max(-reach, Math.min(reach, dxToPlayer));
  const x = Math.max(left + SLIME_IMPACT_RADIUS, Math.min(right - SLIME_IMPACT_RADIUS, centerX + offset));
  const homeFloor = Math.round((boss.homeY + boss.h) / TILE_SIZE);
  const landingTile = Math.floor(x / TILE_SIZE);
  const floorRow = state.tiles.findIndex((row, index) => index >= homeFloor && isSolidTile(row[landingTile]));
  return floorRow < 0 ? { x: boss.homeX + boss.w / 2, y: homeFloor * TILE_SIZE } : { x, y: floorRow * TILE_SIZE };
}

function resolveSlimeImpact(state: GameState, boss: EnemyState, audio: GameAudioEvents): void {
  crackWard(state, boss, audio);
  const { player } = state;
  const violet = boss.phase === 2;
  const crowned = boss.phase === 3;
  const centerX = boss.x + boss.w / 2;
  const floorY = boss.y + boss.h;
  boss.state = 'recover';
  boss.stateTimer = crowned ? 1.45 : violet ? 1.02 : 1.15;
  boss.vx = 0;
  boss.vy = 0;
  state.shakeTimer = Math.max(state.shakeTimer, crowned ? 0.34 : 0.24);
  state.shakeIntensity = Math.max(state.shakeIntensity, crowned ? 5.8 : 4.2);
  audio.bossSlam = true;

  if (Math.abs(player.x + player.w / 2 - centerX) <= SLIME_IMPACT_RADIUS &&
      player.y + player.h > floorY - SLIME_IMPACT_RADIUS && player.y < floorY) {
    damagePlayer(state, crowned ? 3 : 2, centerX, audio, { sourceId: boss.id });
  }
  for (const direction of [-1, 1]) {
    spawnSlimeProjectile(state, boss.id, {
      kind: 'slime_wave',
      x: centerX + direction * 28,
      y: floorY - 8,
      vx: direction * (crowned ? 168 : violet ? 146 : 112),
      vy: 0,
      radius: violet || crowned ? 7 : 6,
      damage: crowned ? 2 : 1,
      life: 1.75,
      color: crowned ? '#ffd859' : violet ? '#d482ff' : '#8ee66b',
    });
  }

  if (violet && state.enemies.filter((enemy) => enemy.alive && enemy.encounterBossId === boss.id).length < 2) {
    const direction = player.x < boss.x ? 1 : -1;
    const tileX = Math.floor((centerX + direction * 48) / TILE_SIZE);
    const leftTile = (state.level.bossArenaStartTileX ?? 0) + 1;
    const helper = createEnemy(state.nextEntityId++, {
      kind: 'slime_green',
      tileX: Math.max(leftTile, Math.min(state.level.widthTiles - 4, tileX)),
      tileY: Math.floor(floorY / TILE_SIZE) - 2,
      patrolRadius: 8,
    });
    helper.encounterBossId = boss.id;
    helper.vy = -130;
    helper.vx = direction * 60;
    state.enemies.push(helper);
  }
}

function spawnSlimeProjectile(
  state: GameState,
  sourceId: number,
  shot: Pick<Projectile, 'kind' | 'x' | 'y' | 'vx' | 'vy' | 'radius' | 'damage' | 'life' | 'color'>
): void {
  state.projectiles.push({
    ...shot,
    sourceId,
    id: state.nextEntityId++,
    maxLife: shot.life,
    fromEnemy: true,
    deflected: false,
    pierceLeft: 0,
    bouncesLeft: 0,
    hitEnemyIds: [],
  });
}
