import { hasGroundAhead, moveAndCollide } from './physics';
import {
  EnemySpawn,
  EnemyState,
  GameAudioEvents,
  GameState,
  TILE_SIZE,
} from './types';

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
        hp: 28,
        maxHp: 28,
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
        kind: 'boss_mushroom',
        x: baseX,
        y: spawn.tileY * TILE_SIZE,
        w: 32,
        h: 32,
        vx: 0,
        vy: 0,
        hp: 32,
        maxHp: 32,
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
        hp: 36,
        maxHp: 36,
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
  const arenaMinX =
    state.bossTriggered && level.bossArenaStartTileX
      ? level.bossArenaStartTileX * TILE_SIZE + 8
      : 0;
  const arenaMaxX = level.widthTiles * TILE_SIZE - 44;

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

    const isStageBoss =
      enemy.kind === 'boss_slime' ||
      enemy.kind === 'boss_scarecrow' ||
      enemy.kind === 'boss_crab' ||
      enemy.kind === 'boss_mushroom' ||
      enemy.kind === 'boss_lava_lizard';
    if (!isStageBoss && distToPlayer > 440) {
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
        // Mine Mid-Boss: Rock Golem — throws bouncing crystal boulders & leaps to slam!
        enemy.stateTimer -= dt;
        if (enemy.state === 'patrol') {
          if (distToPlayer < 220) {
            enemy.facing = dxToPlayer >= 0 ? 1 : -1;
            enemy.vx += (enemy.facing * 36 - enemy.vx) * Math.min(1, dt * 6);
            if (enemy.stateTimer <= 0) {
              enemy.state = 'telegraph';
              enemy.stateTimer = 0.55;
              enemy.vx = 0;
            }
          } else {
            enemy.vx *= Math.max(0, 1 - dt * 8);
          }
        } else if (enemy.state === 'telegraph') {
          enemy.vx *= Math.max(0, 1 - dt * 10);
          if (enemy.stateTimer <= 0) {
            const doBoulder = Math.floor(enemy.animTime) % 2 === 0;
            if (doBoulder) {
              const dir: 1 | -1 = dxToPlayer >= 0 ? 1 : -1;
              enemy.facing = dir;
              state.projectiles.push({
                id: state.nextEntityId++,
                kind: 'boulder',
                x: enemy.x + enemy.w * 0.5 + dir * 14,
                y: enemy.y + 8,
                vx: dir * 135,
                vy: -115,
                radius: 5.5,
                fromEnemy: true,
                damage: 2,
                life: 2.3,
                maxLife: 2.3,
                color: '#7cd4f5',
                deflected: false,
                pierceLeft: 0,
                bouncesLeft: 0,
                hitEnemyIds: [],
              });
              enemy.state = 'recover';
              enemy.stateTimer = 0.95;
            } else {
              enemy.state = 'jump';
              enemy.vx = enemy.facing * 105;
              enemy.vy = -250;
              enemy.onGround = false;
            }
          }
        } else if (enemy.state === 'recover') {
          enemy.vx *= Math.max(0, 1 - dt * 9);
          if (enemy.stateTimer <= 0) {
            enemy.state = 'patrol';
            enemy.stateTimer = 0.95;
          }
        }

        const res = moveAndCollide(enemy, state.tiles, dt, true);
        if (enemy.state === 'jump' && res.landed) {
          enemy.state = 'recover';
          enemy.stateTimer = 1.0;
          enemy.vx = 0;
          state.shakeTimer = Math.max(state.shakeTimer, 0.25);
          state.shakeIntensity = Math.max(state.shakeIntensity, 4.0);
          audio.bossSlam = true;
          for (const dir of [-1, 1] as const) {
            state.projectiles.push({
              id: state.nextEntityId++,
              kind: 'slime_wave',
              x: enemy.x + enemy.w * 0.5 + dir * 16,
              y: enemy.y + enemy.h - 6,
              vx: dir * 105,
              vy: 0,
              radius: 5,
              fromEnemy: true,
              damage: 1,
              life: 1.4,
              maxLife: 1.4,
              color: '#8cf4ff',
              deflected: false,
              pierceLeft: 0,
              bouncesLeft: 0,
              hitEnemyIds: [],
            });
          }
          // Awakened Rock Golem shakes loose 3 crystal stalactites from the cavern ceiling!
          for (let k = -1; k <= 1; k++) {
            state.projectiles.push({
              id: state.nextEntityId++,
              kind: 'stalactite',
              x: player.x + k * 48 + (Math.random() - 0.5) * 16,
              y: state.cameraY - 8 - Math.abs(k) * 18,
              vx: 0,
              vy: 155,
              radius: 5,
              fromEnemy: true,
              damage: 1,
              life: 2.0,
              maxLife: 2.0,
              color: '#9bf5ff',
              deflected: false,
              pierceLeft: 0,
              bouncesLeft: 0,
              hitEnemyIds: [],
            });
          }
        }
        break;
      }

      case 'boss_scarecrow': {
        // Stage 1 Boss: 暴走南瓜稻草人 — Whirlwind scythe dash + bouncing pumpkin rain!
        if (!state.bossTriggered) {
          moveAndCollide(enemy, state.tiles, dt, true, arenaMinX, arenaMaxX);
          break;
        }
        enemy.stateTimer -= dt;
        if (enemy.state === 'patrol') {
          enemy.facing = dxToPlayer >= 0 ? 1 : -1;
          enemy.vx *= Math.max(0, 1 - dt * 8);
          if (enemy.stateTimer <= 0) {
            enemy.state = 'telegraph';
            enemy.stateTimer = 0.52;
          }
        } else if (enemy.state === 'telegraph') {
          enemy.facing = dxToPlayer >= 0 ? 1 : -1;
          enemy.vx = 0;
          if (enemy.stateTimer <= 0) {
            const doToss = Math.floor(enemy.animTime * 1.3) % 2 === 0;
            if (doToss) {
              for (const speedMul of [0.7, 1.05, 1.4]) {
                state.projectiles.push({
                  id: state.nextEntityId++,
                  kind: 'enemy_pumpkin',
                  x: enemy.x + enemy.w * 0.5 + enemy.facing * 10,
                  y: enemy.y + 8,
                  vx: enemy.facing * 95 * speedMul,
                  vy: -175,
                  radius: 5.5,
                  fromEnemy: true,
                  damage: 1,
                  life: 2.6,
                  maxLife: 2.6,
                  color: '#ff8a2b',
                  deflected: false,
                  pierceLeft: 0,
                  bouncesLeft: 2,
                  hitEnemyIds: [],
                });
              }
              enemy.state = 'recover';
              enemy.stateTimer = 0.95;
            } else {
              enemy.state = 'charge';
              enemy.stateTimer = 0.72;
              enemy.vx = enemy.facing * 172;
              enemy.vy = -125;
              enemy.onGround = false;
            }
          }
        } else if (enemy.state === 'charge') {
          enemy.vx = enemy.facing * 172;
          if (enemy.stateTimer <= 0) {
            enemy.state = 'recover';
            enemy.stateTimer = 0.78;
          }
        } else {
          enemy.vx *= Math.max(0, 1 - dt * 9);
          if (enemy.stateTimer <= 0) {
            enemy.state = 'patrol';
            enemy.stateTimer = 0.65;
          }
        }
        const res = moveAndCollide(enemy, state.tiles, dt, true, arenaMinX, arenaMaxX);
        if (res.hitWallLeft) enemy.facing = 1;
        if (res.hitWallRight) enemy.facing = -1;
        break;
      }

      case 'boss_crab': {
        // Stage 2 Boss: 海盗巨钳蟹船长 — Crashing claw slam surf waves + mini crab summons!
        if (!state.bossTriggered) {
          moveAndCollide(enemy, state.tiles, dt, true, arenaMinX, arenaMaxX);
          break;
        }
        enemy.stateTimer -= dt;
        if (enemy.state === 'patrol') {
          enemy.facing = dxToPlayer >= 0 ? 1 : -1;
          enemy.vx += (enemy.facing * 52 - enemy.vx) * Math.min(1, dt * 6);
          if (enemy.stateTimer <= 0) {
            enemy.state = 'telegraph';
            enemy.stateTimer = 0.48;
            enemy.vx = 0;
          }
        } else if (enemy.state === 'telegraph') {
          enemy.vx = 0;
          if (enemy.stateTimer <= 0) {
            const doJumpSlam = Math.floor(enemy.animTime) % 2 === 0;
            if (doJumpSlam) {
              enemy.state = 'jump';
              enemy.vx = Math.max(-135, Math.min(135, dxToPlayer * 1.1));
              enemy.vy = -275;
              enemy.onGround = false;
            } else {
              enemy.state = 'charge';
              enemy.stateTimer = 0.68;
              enemy.vx = enemy.facing * 180;
            }
          }
        } else if (enemy.state === 'charge') {
          enemy.vx = enemy.facing * 180;
          if (enemy.stateTimer <= 0) {
            enemy.state = 'recover';
            enemy.stateTimer = 0.78;
          }
        } else if (enemy.state === 'recover') {
          enemy.vx *= Math.max(0, 1 - dt * 9);
          if (enemy.stateTimer <= 0) {
            enemy.state = 'patrol';
            enemy.stateTimer = 0.65;
          }
        }
        const res = moveAndCollide(enemy, state.tiles, dt, true, arenaMinX, arenaMaxX);
        if (res.hitWallLeft) enemy.facing = 1;
        if (res.hitWallRight) enemy.facing = -1;
        if (enemy.state === 'jump' && res.landed) {
          enemy.state = 'recover';
          enemy.stateTimer = 0.85;
          enemy.vx = 0;
          state.shakeTimer = Math.max(state.shakeTimer, 0.28);
          state.shakeIntensity = Math.max(state.shakeIntensity, 4.4);
          audio.bossSlam = true;
          for (const dir of [-1, 1] as const) {
            state.projectiles.push({
              id: state.nextEntityId++,
              kind: 'sea_wave',
              x: enemy.x + enemy.w * 0.5 + dir * 18,
              y: enemy.y + enemy.h - 7,
              vx: dir * 126,
              vy: 0,
              radius: 6,
              fromEnemy: true,
              damage: 1,
              life: 1.7,
              maxLife: 1.7,
              color: '#6ce8ff',
              deflected: false,
              pierceLeft: 0,
              bouncesLeft: 0,
              hitEnemyIds: [],
            });
          }
          // Summon a mini scuttling crab helper if fewer than 2!
          const miniCrabs = state.enemies.filter((e) => e.alive && e.kind === 'crab').length;
          if (miniCrabs < 2) {
            const minion = createEnemy(state.nextEntityId++, {
              kind: 'crab',
              tileX: Math.max(
                (state.level.bossArenaStartTileX ?? 4) + 3,
                Math.floor(enemy.x / TILE_SIZE)
              ),
              tileY: 14,
              patrolRadius: 6,
            });
            minion.hp = 3;
            minion.maxHp = 3;
            minion.vy = -145;
            state.enemies.push(minion);
          }
        }
        break;
      }

      case 'boss_mushroom': {
        // Stage 3 Boss: 幻光菌伞女王 — Floating teleporting spore-ring caster!
        if (!state.bossTriggered) {
          break;
        }
        enemy.stateTimer -= dt;
        const hoverY = 122 + Math.sin(enemy.animTime * 3.0) * 18;
        if (enemy.state === 'patrol' || enemy.state === 'hover_cast') {
          enemy.facing = dxToPlayer >= 0 ? 1 : -1;
          const mid = (arenaMinX + arenaMaxX) * 0.5;
          const desiredX = player.x < mid ? arenaMaxX - 65 : arenaMinX + 42;
          enemy.vx += ((desiredX - enemy.x) * 2.0 - enemy.vx) * Math.min(1, dt * 4);
          enemy.vy = (hoverY - enemy.y) * 3.5;

          if (enemy.stateTimer <= 0) {
            // Radial burst of 6 bioluminescent spores!
            const cx = enemy.x + enemy.w * 0.5;
            const cy = enemy.y + enemy.h * 0.5;
            for (let i = 0; i < 6; i++) {
              const a = (Math.PI * 2 * i) / 6 + enemy.animTime * 0.4;
              state.projectiles.push({
                id: state.nextEntityId++,
                kind: 'spore',
                x: cx,
                y: cy,
                vx: Math.cos(a) * 104,
                vy: Math.sin(a) * 104,
                radius: 4.5,
                fromEnemy: true,
                damage: 1,
                life: 2.5,
                maxLife: 2.5,
                color: i % 2 === 0 ? '#7ef7ff' : '#d482ff',
                deflected: false,
                pierceLeft: 0,
                bouncesLeft: 0,
                hitEnemyIds: [],
              });
            }
            enemy.state = 'telegraph';
            enemy.stateTimer = 0.8;
          }
          moveAndCollide(enemy, state.tiles, dt, false, arenaMinX, arenaMaxX);
        } else if (enemy.state === 'telegraph') {
          enemy.vx *= 0.85;
          enemy.vy = (hoverY - enemy.y) * 3;
          if (enemy.stateTimer <= 0) {
            // Teleport blink across the arena with glowing spore burst!
            for (let i = 0; i < 14; i++) {
              state.particles.push({
                x: enemy.x + enemy.w * 0.5,
                y: enemy.y + enemy.h * 0.5,
                vx: (Math.random() - 0.5) * 90,
                vy: (Math.random() - 0.5) * 90,
                size: 3,
                color: i % 2 === 0 ? '#8ef7ff' : '#d482ff',
                life: 0.45,
                maxLife: 0.45,
                gravity: 0,
                glow: true,
              });
            }
            const mid = (arenaMinX + arenaMaxX) * 0.5;
            enemy.x = enemy.x < mid ? arenaMaxX - 74 : arenaMinX + 44;
            enemy.y = 148;
            enemy.state = 'recover';
            enemy.stateTimer = 1.15; // Vulnerable lower hover window!
          }
          moveAndCollide(enemy, state.tiles, dt, false, arenaMinX, arenaMaxX);
        } else {
          enemy.vx *= 0.9;
          enemy.vy = (182 - enemy.y) * 2.5; // Drops lower so melee players can combo her!
          if (enemy.stateTimer <= 0) {
            enemy.state = 'hover_cast';
            enemy.stateTimer = 1.25;
          }
          moveAndCollide(enemy, state.tiles, dt, false, arenaMinX, arenaMaxX);
        }
        break;
      }

      case 'boss_lava_lizard': {
        // Stage 5 Boss: 熔岩炎魔蜥 — Parabolic magma fireballs + blazing rush (pogo S+J its back for crit!)
        if (!state.bossTriggered) {
          moveAndCollide(enemy, state.tiles, dt, true, arenaMinX, arenaMaxX);
          break;
        }
        enemy.stateTimer -= dt;
        if (enemy.state === 'patrol') {
          enemy.facing = dxToPlayer >= 0 ? 1 : -1;
          enemy.vx += (enemy.facing * 56 - enemy.vx) * Math.min(1, dt * 6);
          if (enemy.stateTimer <= 0) {
            enemy.state = 'telegraph';
            enemy.stateTimer = 0.45;
            enemy.vx = 0;
          }
        } else if (enemy.state === 'telegraph') {
          enemy.facing = dxToPlayer >= 0 ? 1 : -1;
          enemy.vx = 0;
          if (enemy.stateTimer <= 0) {
            const doSpit = Math.floor(enemy.animTime * 1.2) % 2 === 0;
            if (doSpit) {
              for (const arc of [-1, 0, 1]) {
                state.projectiles.push({
                  id: state.nextEntityId++,
                  kind: 'magma_ball',
                  x: enemy.x + enemy.w * 0.5 + enemy.facing * 14,
                  y: enemy.y + 6,
                  vx: enemy.facing * (115 + arc * 35),
                  vy: -185 - Math.abs(arc) * 25,
                  radius: 5.5,
                  fromEnemy: true,
                  damage: 1,
                  life: 2.3,
                  maxLife: 2.3,
                  color: '#ff6b1a',
                  deflected: false,
                  pierceLeft: 0,
                  bouncesLeft: 0,
                  hitEnemyIds: [],
                });
              }
              enemy.state = 'recover';
              enemy.stateTimer = 0.85;
            } else {
              enemy.state = 'charge';
              enemy.stateTimer = 0.82;
              enemy.vx = enemy.facing * 205;
            }
          }
        } else if (enemy.state === 'charge') {
          enemy.vx = enemy.facing * 205;
          if (Math.floor(state.elapsedTime * 30) % 2 === 0) {
            state.particles.push({
              x: enemy.x + enemy.w * 0.5,
              y: enemy.y + enemy.h - 2,
              vx: -enemy.facing * 35,
              vy: -30,
              size: 3,
              color: '#ff9633',
              life: 0.35,
              maxLife: 0.35,
              gravity: 40,
              glow: true,
            });
          }
          if (enemy.stateTimer <= 0) {
            enemy.state = 'recover';
            enemy.stateTimer = 0.88;
          }
        } else {
          enemy.vx *= Math.max(0, 1 - dt * 9);
          if (enemy.stateTimer <= 0) {
            enemy.state = 'patrol';
            enemy.stateTimer = 0.6;
          }
        }
        const res = moveAndCollide(enemy, state.tiles, dt, true, arenaMinX, arenaMaxX);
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

function updateThreePhaseBoss(
  state: GameState,
  boss: EnemyState,
  dxToPlayer: number,
  dt: number,
  arenaMinX: number,
  arenaMaxX: number,
  audio: GameAudioEvents
): void {
  const { player } = state;
  boss.stateTimer -= dt;

  // PHASE 3: 浮空星冠暗影领主
  if (boss.phase === 3) {
    const hoverTargetY = 128 + Math.sin(boss.animTime * 3.2) * 14;

    if (boss.state === 'hover_cast' || boss.state === 'patrol') {
      boss.facing = dxToPlayer >= 0 ? 1 : -1;
      const arenaMidX = (arenaMinX + arenaMaxX) * 0.5;
      const desiredX = player.x < arenaMidX ? arenaMaxX - 75 : arenaMinX + 45;
      boss.vx += ((desiredX - boss.x) * 2.2 - boss.vx) * Math.min(1, dt * 4);
      boss.vy = (hoverTargetY - boss.y) * 3.8;

      if (boss.stateTimer <= 0) {
        const cx = boss.x + boss.w * 0.5;
        const cy = boss.y + boss.h * 0.5;
        const baseAngle = Math.atan2(
          player.y + player.h * 0.5 - cy,
          player.x + player.w * 0.5 - cx
        );
        for (let k = -2; k <= 2; k++) {
          const a = baseAngle + k * 0.24;
          state.projectiles.push({
            id: state.nextEntityId++,
            kind: 'boss_star',
            x: cx,
            y: cy,
            vx: Math.cos(a) * 128,
            vy: Math.sin(a) * 128,
            radius: 5,
            fromEnemy: true,
            damage: 1,
            life: 2.8,
            maxLife: 2.8,
            color: k % 2 === 0 ? '#ffd859' : '#e08aff',
            deflected: false,
            pierceLeft: 0,
            bouncesLeft: 0,
            hitEnemyIds: [],
          });
        }
        boss.state = 'telegraph';
        boss.stateTimer = 0.7;
      }
      moveAndCollide(boss, state.tiles, dt, false, arenaMinX, arenaMaxX);
      return;
    }

    if (boss.state === 'telegraph') {
      const targetX = Math.max(arenaMinX + 8, Math.min(arenaMaxX - boss.w - 8, player.x - 12));
      boss.vx = (targetX - boss.x) * 5.2;
      boss.vy = (108 - boss.y) * 5.0;
      if (boss.stateTimer <= 0) {
        boss.state = 'jump';
        boss.vx = 0;
        boss.vy = 330;
      }
      moveAndCollide(boss, state.tiles, dt, false, arenaMinX, arenaMaxX);
      return;
    }

    if (boss.state === 'jump') {
      const res = moveAndCollide(boss, state.tiles, dt, true, arenaMinX, arenaMaxX);
      if (res.landed || boss.onGround) {
        boss.state = 'recover';
        boss.stateTimer = 1.05;
        boss.vx = 0;
        state.shakeTimer = 0.3;
        state.shakeIntensity = 5.0;
        audio.bossSlam = true;
        for (const dir of [-1, 1] as const) {
          state.projectiles.push({
            id: state.nextEntityId++,
            kind: 'slime_wave',
            x: boss.x + boss.w * 0.5 + dir * 18,
            y: boss.y + boss.h - 6,
            vx: dir * 138,
            vy: 0,
            radius: 5,
            fromEnemy: true,
            damage: 1,
            life: 1.7,
            maxLife: 1.7,
            color: '#ffd859',
            deflected: false,
            pierceLeft: 0,
            bouncesLeft: 0,
            hitEnemyIds: [],
          });
        }
      }
      return;
    }

    boss.vx *= Math.max(0, 1 - dt * 10);
    moveAndCollide(boss, state.tiles, dt, true, arenaMinX, arenaMaxX);
    if (boss.stateTimer <= 0) {
      boss.state = 'hover_cast';
      boss.stateTimer = 1.15;
    }
    return;
  }

  // PHASE 1 & PHASE 2
  const isPhase2 = boss.phase === 2;

  if (boss.state === 'patrol') {
    boss.facing = dxToPlayer >= 0 ? 1 : -1;
    boss.vx *= Math.max(0, 1 - dt * 8);
    if (boss.onGround && boss.stateTimer <= 0) {
      boss.state = 'telegraph';
      boss.stateTimer = isPhase2 ? 0.44 : 0.6;
    }
  } else if (boss.state === 'telegraph') {
    boss.facing = dxToPlayer >= 0 ? 1 : -1;
    boss.vx *= Math.max(0, 1 - dt * 10);
    if (boss.stateTimer <= 0) {
      const doJump = Math.floor(boss.animTime) % 2 === 0 || Math.abs(dxToPlayer) > 105;
      if (doJump) {
        boss.state = 'jump';
        boss.vx = Math.max(-145, Math.min(145, dxToPlayer * 1.15));
        boss.vy = isPhase2 ? -325 : -285;
        boss.onGround = false;
        boss.stateTimer = 0.35;
      } else {
        boss.state = 'charge';
        boss.stateTimer = isPhase2 ? 0.72 : 0.65;
        boss.vx = boss.facing * (isPhase2 ? 172 : 138);
      }
    }
  } else if (boss.state === 'jump') {
    if (isPhase2 && boss.stateTimer <= 0 && boss.vy > -35) {
      boss.stateTimer = 99;
      for (const spreadVx of [-78, 0, 78]) {
        state.projectiles.push({
          id: state.nextEntityId++,
          kind: 'spore',
          x: boss.x + boss.w * 0.5,
          y: boss.y + boss.h * 0.5,
          vx: spreadVx,
          vy: 58,
          radius: 4,
          fromEnemy: true,
          damage: 1,
          life: 2.2,
          maxLife: 2.2,
          color: '#d482ff',
          deflected: false,
          pierceLeft: 0,
          bouncesLeft: 0,
          hitEnemyIds: [],
        });
      }
    }
  } else if (boss.state === 'charge') {
    boss.vx = boss.facing * (isPhase2 ? 172 : 138);
    if (boss.stateTimer <= 0) {
      boss.state = 'recover';
      boss.stateTimer = isPhase2 ? 0.56 : 0.84;
    }
  } else if (boss.state === 'recover') {
    boss.vx *= Math.max(0, 1 - dt * 9);
    if (boss.stateTimer <= 0) {
      boss.state = 'patrol';
      boss.stateTimer = isPhase2 ? 0.42 : 0.72;
    }
  }

  const res = moveAndCollide(boss, state.tiles, dt, true, arenaMinX, arenaMaxX);
  if (res.hitWallLeft) {
    boss.facing = 1;
    if (boss.state === 'charge') {
      boss.state = 'recover';
      boss.stateTimer = 0.55;
    }
  }
  if (res.hitWallRight) {
    boss.facing = -1;
    if (boss.state === 'charge') {
      boss.state = 'recover';
      boss.stateTimer = 0.55;
    }
  }

  if (boss.state === 'jump' && res.landed) {
    boss.state = 'recover';
    boss.stateTimer = isPhase2 ? 0.62 : 0.9;
    boss.vx = 0;
    state.shakeTimer = Math.max(state.shakeTimer, 0.25);
    state.shakeIntensity = Math.max(state.shakeIntensity, 4.2);
    audio.bossSlam = true;

    for (const dir of [-1, 1] as const) {
      state.projectiles.push({
        id: state.nextEntityId++,
        kind: 'slime_wave',
        x: boss.x + boss.w * 0.5 + dir * 16,
        y: boss.y + boss.h - 6,
        vx: dir * (isPhase2 ? 124 : 94),
        vy: 0,
        radius: 5,
        fromEnemy: true,
        damage: 1,
        life: 1.5,
        maxLife: 1.5,
        color: isPhase2 ? '#d482ff' : '#8ee66b',
        deflected: false,
        pierceLeft: 0,
        bouncesLeft: 0,
        hitEnemyIds: [],
      });
    }

    const activeHelpers = state.enemies.filter((e) => e.alive && e.kind === 'slime_green').length;
    if (isPhase2 && activeHelpers < 2) {
      const summonTileX = Math.max(
        (state.level.bossArenaStartTileX ?? 192) + 4,
        Math.min(state.level.widthTiles - 10, Math.floor((boss.x + boss.w * 0.5) / TILE_SIZE))
      );
      const helper = createEnemy(state.nextEntityId++, {
        kind: 'slime_green',
        tileX: summonTileX,
        tileY: 14,
        patrolRadius: 8,
      });
      helper.vy = -165;
      helper.vx = (player.x > boss.x ? 1 : -1) * 55;
      state.enemies.push(helper);
    }
  }
}
