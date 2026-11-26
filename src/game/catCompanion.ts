import { hasBlessing } from './blessings';
import { addBondEnergy, damageEnemy, getActiveWeapon, triggerPumpkinExplosion } from './combat';
import { hasGroundAhead, moveAndCollide } from './physics';
import { evaluateAchievements, getJettAffinityLevel } from './saveSystem';
import {
  CatIdleAction,
  CatState,
  EnemyState,
  GameAudioEvents,
  GameState,
  JettCostume,
  PlayerState,
  TILE_SIZE,
} from './types';

const FOLLOW_DISTANCE = 26;
const CAT_SPEED = 136;
const CAT_JUMP_VELOCITY = -290;
const CAT_ASSIST_COOLDOWN = 1.75;
const LOCK_ON_RANGE = 185;

export function createCatState(
  player: PlayerState,
  costume: JettCostume = 'none',
  affinityLevel = 1
): CatState {
  const catX = Math.max(4, player.x - FOLLOW_DISTANCE);
  const catY = player.y + (player.h - 13);
  return {
    name: 'Jett',
    x: catX,
    y: catY,
    w: 16,
    h: 13,
    vx: 0,
    vy: 0,
    facing: player.facing,
    onGround: true,
    animTime: 0,
    mood: 'calm',
    moodTimer: 0,
    idleAction: 'none',
    idleActionTimer: 0,
    wanderTargetX: catX,
    hugTimer: 0,
    assistCooldown: 0,
    pounceTimer: 0,
    lockedEnemyId: null,
    pounceDealtDamage: false,
    hintMushroomId: null,
    afterimages: [],
    speechText: '',
    speechTimer: 0,
    costume,
    affinityLevel,
  };
}

export function triggerHugJett(
  state: GameState,
  audio: GameAudioEvents
): boolean {
  const { player, cat } = state;
  if (player.hugTimer > 0) return false;

  const targetX = player.x + (player.facing > 0 ? player.w - 3 : -cat.w + 3);
  cat.x = Math.max(4, targetX);
  cat.y = player.y + (player.h - cat.h);
  cat.vx = 0;
  cat.vy = 0;
  cat.facing = player.facing > 0 ? -1 : 1;
  cat.idleAction = 'none';
  cat.pounceTimer = 0;
  cat.lockedEnemyId = null;
  cat.hugTimer = 1.15;
  cat.mood = 'love';
  cat.moodTimer = 1.65;

  player.hugTimer = 1.15;
  player.vx = 0;
  audio.catPurr = true;

  // Persistent hug counter + affinity XP + Bond Energy boost!
  state.saveData.stats.totalHugs += 1;
  let hugLabel = '抱抱 Jett ♥';
  if (player.hugBondCooldown <= 0) {
    player.hugBondCooldown = 4.0;
    state.saveData.jettAffinityXp += 4;
    cat.affinityLevel = getJettAffinityLevel(state.saveData.jettAffinityXp);
    const gained = addBondEnergy(state, 22);
    hugLabel = gained > 0 ? `抱抱 Jett ♥ 羁绊+${gained}` : '抱抱 Jett ♥ 羁绊已满!';
    if (hasBlessing(state, 'bond_surge') && player.hp < player.maxHp) {
      player.hp = Math.min(player.maxHp, player.hp + 1);
      hugLabel = '抱抱 Jett ♥ +1 HP!';
    }
  }
  evaluateAchievements(state, audio);

  state.floatingTexts.push({
    x: (player.x + cat.x + cat.w) * 0.5,
    y: player.y - 10,
    vy: -24,
    text: hugLabel,
    color: '#ff9ec4',
    size: 16,
    life: 1.15,
    maxLife: 1.15,
  });

  for (let i = 0; i < 10; i++) {
    state.particles.push({
      x: (player.x + player.w * 0.5 + cat.x + cat.w * 0.5) * 0.5 + (Math.random() - 0.5) * 14,
      y: player.y + 4 + (Math.random() - 0.5) * 8,
      vx: (Math.random() - 0.5) * 32,
      vy: -22 - Math.random() * 28,
      size: i % 2 === 0 ? 3 : 2,
      color: i % 2 === 0 ? '#ff7ea8' : '#ffd1e0',
      life: 0.65 + Math.random() * 0.35,
      maxLife: 1.0,
      gravity: -10,
      glow: true,
    });
  }

  return true;
}

function isStageBossEnemy(kind: EnemyState['kind']): boolean {
  return (
    kind === 'boss_slime' ||
    kind === 'boss_scarecrow' ||
    kind === 'boss_crab' ||
    kind === 'boss_mushroom' ||
    kind === 'boss_lava_lizard'
  );
}

function findLockTarget(state: GameState): EnemyState | null {
  const { player, cat } = state;
  let best: EnemyState | null = null;
  let bestDist = LOCK_ON_RANGE;

  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;
    if (isStageBossEnemy(enemy.kind) && !state.bossTriggered) continue;
    if (
      state.level.sealPedestalTileX &&
      !state.sealUnlocked &&
      enemy.x > state.level.sealPedestalTileX * TILE_SIZE + 20
    ) {
      continue;
    }

    const ex = enemy.x + enemy.w * 0.5;
    const ey = enemy.y + enemy.h * 0.5;
    const distPlayer = Math.hypot(
      ex - (player.x + player.w * 0.5),
      ey - (player.y + player.h * 0.5)
    );
    const distCat = Math.hypot(
      ex - (cat.x + cat.w * 0.5),
      ey - (cat.y + cat.h * 0.5)
    );
    const score = Math.min(distPlayer, distCat);

    if (distPlayer <= LOCK_ON_RANGE + 30 && score < bestDist) {
      bestDist = score;
      best = enemy;
    }
  }
  return best;
}

function pickNextIdleAction(cat: CatState, player: PlayerState): void {
  const roll = Math.random();
  let next: CatIdleAction;
  if (cat.idleAction === 'none' || roll < 0.44) {
    next = 'loaf';
    cat.idleActionTimer = 4.0 + Math.random() * 2.4;
  } else if (roll < 0.64) {
    next = 'stretch';
    cat.idleActionTimer = 1.9;
  } else if (roll < 0.82) {
    next = 'groom';
    cat.idleActionTimer = 2.6;
  } else {
    next = 'wander';
    cat.idleActionTimer = 2.4;
    const dir = Math.random() < 0.5 ? -1 : 1;
    cat.wanderTargetX = Math.max(12, player.x + dir * (22 + Math.random() * 28));
  }
  cat.idleAction = next;
}

function applyWeaponJettSynergy(
  state: GameState,
  target: EnemyState,
  audio: GameAudioEvents
): void {
  const weapon = getActiveWeapon(state.player);
  const { cat } = state;
  const tx = target.x + target.w * 0.5;
  const ty = target.y + target.h * 0.5;

  if (weapon === 'wand') {
    // Release 2 mini homing star bolts!
    for (const dy of [-55, 55]) {
      state.projectiles.push({
        id: state.nextEntityId++,
        kind: 'star',
        x: tx,
        y: ty,
        vx: cat.facing * 195,
        vy: dy,
        radius: 4,
        fromEnemy: false,
        damage: 2,
        life: 1.2,
        maxLife: 1.2,
        color: '#9cf7ff',
        deflected: false,
        pierceLeft: 1,
        bouncesLeft: 0,
        hitEnemyIds: [target.id],
        homing: true,
      });
    }
  } else if (weapon === 'hammer') {
    // Jett claw triggers armor-break stun!
    if (!isStageBossEnemy(target.kind)) {
      target.stunTimer = Math.max(target.stunTimer, 1.4);
    }
  } else if (weapon === 'pumpkin') {
    // Mini fiery firecracker pop!
    triggerPumpkinExplosion(state, tx, ty, 30, 2, audio);
  } else if (weapon === 'slingshot') {
    state.projectiles.push({
      id: state.nextEntityId++,
      kind: 'acorn',
      x: tx,
      y: ty - 4,
      vx: cat.facing * 260,
      vy: -30,
      radius: 3.5,
      fromEnemy: false,
      damage: 2,
      life: 1.0,
      maxLife: 1.0,
      color: '#ffd070',
      deflected: false,
      pierceLeft: 0,
      bouncesLeft: 2,
      hitEnemyIds: [target.id],
    });
  } else if (weapon === 'sword') {
    state.projectiles.push({
      id: state.nextEntityId++,
      kind: 'shockwave',
      x: tx,
      y: ty,
      vx: cat.facing * 210,
      vy: 0,
      radius: 5,
      fromEnemy: false,
      damage: 2,
      life: 0.24,
      maxLife: 0.24,
      color: '#8cf7ff',
      deflected: false,
      pierceLeft: 2,
      bouncesLeft: 0,
      hitEnemyIds: [target.id],
    });
  }
}

export function updateCatCompanion(
  state: GameState,
  dt: number,
  audio: GameAudioEvents
): void {
  const { player, cat, level } = state;
  cat.animTime += dt;

  // Natural diegetic Jett guidance speech bubble timer (Level 1 gentle coaching!)
  if (cat.speechTimer > 0) {
    cat.speechTimer = Math.max(0, cat.speechTimer - dt);
    if (cat.speechTimer === 0) cat.speechText = '';
  }
  if (state.mode === 'playing' && !state.isHomestead && state.dialogueQueue.length === 0) {
    const pTileX = player.x / TILE_SIZE;
    for (const tz of state.tutorials) {
      if (!tz.triggered && pTileX >= tz.minTileX && pTileX <= tz.maxTileX) {
        tz.triggered = true;
        cat.speechText = tz.text;
        cat.speechTimer = 4.8;
        break;
      }
    }
  }

  for (const img of cat.afterimages) {
    img.life -= dt;
  }
  cat.afterimages = cat.afterimages.filter((img) => img.life > 0);

  // During Human-Cat Bond Ultimate: Jett fuses into Whirlwind or hovers skyward for Meteor Rain!
  if (player.ultimateActiveTimer > 0) {
    cat.idleAction = 'none';
    cat.mood = 'pounce';
    if (player.ultimateKind === 'whirlwind') {
      const orbitA = state.elapsedTime * 22;
      cat.x = player.x + Math.cos(orbitA) * 14;
      cat.y = player.y + 2 + Math.sin(orbitA) * 8;
      cat.facing = player.facing;
    } else {
      cat.x = player.x + player.facing * 12;
      cat.y = player.y - 34 + Math.sin(state.elapsedTime * 12) * 4;
      cat.facing = player.facing;
    }
    if (Math.floor(cat.animTime * 45) % 2 === 0) {
      cat.afterimages.push({
        x: cat.x,
        y: cat.y,
        facing: cat.facing,
        life: 0.2,
        maxLife: 0.2,
      });
    }
    return;
  }

  if (cat.assistCooldown > 0) cat.assistCooldown = Math.max(0, cat.assistCooldown - dt);
  if (cat.hugTimer > 0) {
    cat.hugTimer = Math.max(0, cat.hugTimer - dt);
    cat.vx = 0;
    cat.vy = 0;
    return;
  }
  if (cat.moodTimer > 0) {
    cat.moodTimer = Math.max(0, cat.moodTimer - dt);
    if (cat.moodTimer === 0 && cat.mood !== 'pounce') {
      cat.mood = 'calm';
    }
  }

  // 1. Auto-lock-on enemy detection
  const lockedTarget = state.mode === 'playing' && !state.isHomestead ? findLockTarget(state) : null;
  cat.lockedEnemyId = lockedTarget ? lockedTarget.id : null;

  const frenzy = hasBlessing(state, 'jett_frenzy');
  const cdBase = frenzy ? CAT_ASSIST_COOLDOWN * 0.5 : CAT_ASSIST_COOLDOWN;

  if (lockedTarget) {
    cat.idleAction = 'none';
    if (cat.pounceTimer <= 0) {
      if (cat.moodTimer <= 0) cat.mood = 'lock';
      if (cat.assistCooldown <= 0) {
        const tx = lockedTarget.x + lockedTarget.w * 0.5;
        const ty = lockedTarget.y + lockedTarget.h * 0.5;
        const cx = cat.x + cat.w * 0.5;
        const cy = cat.y + cat.h * 0.5;
        const dx = tx - cx;
        const dy = ty - cy;
        const dist = Math.hypot(dx, dy) || 1;

        cat.pounceTimer = 0.42;
        cat.pounceDealtDamage = false;
        cat.assistCooldown = cdBase;
        cat.mood = 'pounce';
        cat.moodTimer = 0.6;
        cat.facing = dx >= 0 ? 1 : -1;

        const dashSpeed = frenzy ? 285 : 245;
        cat.vx = (dx / dist) * dashSpeed;
        cat.vy = Math.min(-115, (dy / dist) * dashSpeed - 45);
        cat.onGround = false;
        audio.catMeow = true;

        state.floatingTexts.push({
          x: cx,
          y: cat.y - 6,
          vy: -28,
          text: frenzy ? 'Jett: 暴走喵斩!' : 'Jett: 喵!',
          color: frenzy ? '#ffe46b' : '#b8f7ff',
          size: 14,
          life: 0.55,
          maxLife: 0.55,
        });
      }
    }
  }

  // 2. Mushroom scent hint when Dandan is hurt
  cat.hintMushroomId = null;
  if (!lockedTarget && player.hp < player.maxHp && cat.pounceTimer <= 0) {
    let bestDist = 155;
    for (const m of state.mushrooms) {
      if (m.collected || m.kind !== 'red') continue;
      const d = Math.hypot(m.x - player.x, m.y - player.y);
      if (d < bestDist) {
        bestDist = d;
        cat.hintMushroomId = m.id;
      }
    }
    if (cat.hintMushroomId !== null && cat.moodTimer <= 0) {
      cat.mood = 'mushroom';
    }
  }

  // 3. Wind-Dash Pounce execution
  if (cat.pounceTimer > 0) {
    cat.pounceTimer = Math.max(0, cat.pounceTimer - dt);
    if (Math.floor(cat.animTime * 45) % 2 === 0) {
      cat.afterimages.push({
        x: cat.x,
        y: cat.y,
        facing: cat.facing,
        life: 0.18,
        maxLife: 0.18,
      });
    }

    const target = state.enemies.find((e) => e.id === cat.lockedEnemyId && e.alive);
    if (target && !cat.pounceDealtDamage) {
      const tx = target.x + target.w * 0.5;
      const ty = target.y + target.h * 0.5;
      const cx = cat.x + cat.w * 0.5;
      const cy = cat.y + cat.h * 0.5;
      const dx = tx - cx;
      const dy = ty - cy;
      const dist = Math.hypot(dx, dy) || 1;

      cat.vx += ((dx / dist) * 255 - cat.vx) * Math.min(1, dt * 10);
      cat.vy += ((dy / dist) * 220 - cat.vy) * Math.min(1, dt * 7);
      cat.facing = dx >= 0 ? 1 : -1;

      if (dist < Math.max(24, target.w * 0.5 + 10)) {
        cat.pounceDealtDamage = true;
        const activeWeapon = getActiveWeapon(player);
        const affinityBonus = Math.floor((cat.affinityLevel - 1) / 2);
        const dmg = 2 + affinityBonus + (activeWeapon === 'boomerang' ? 1 : 0);
        const isCrit = frenzy || activeWeapon === 'boomerang';
        damageEnemy(state, target, dmg, cat.facing, null, audio, isCrit, activeWeapon === 'hammer');
        addBondEnergy(state, 9);
        applyWeaponJettSynergy(state, target, audio);

        state.slashes.push({
          x: tx,
          y: ty,
          facing: cat.facing,
          life: 0.22,
          maxLife: 0.22,
          isCatClaw: true,
        });
        cat.vx = -cat.facing * 95;
        cat.vy = -125;
      }
    }
  } else {
    // 4. Autonomous Idle Cat Behaviors (Loaf / Stretch / Groom / Wander + Campfire Warming!)
    const nearLitCp = state.checkpoints.find(
      (cp) =>
        cp.lit &&
        Math.abs(player.x - cp.tileX * TILE_SIZE) < 76 &&
        Math.abs(player.y - cp.tileY * TILE_SIZE) < 38
    );

    if (!lockedTarget && player.idleTime >= 2.8 && cat.onGround) {
      if (nearLitCp) {
        const cozyX = nearLitCp.tileX * TILE_SIZE - 20;
        const dxFire = cozyX - cat.x;
        if (Math.abs(dxFire) > 6) {
          cat.idleAction = 'wander';
          cat.facing = dxFire >= 0 ? 1 : -1;
          cat.vx = cat.facing * 64;
        } else {
          cat.vx = 0;
          cat.facing = 1;
          cat.idleAction = 'loaf';
          cat.mood = 'cozy';
        }
      } else {
        if (cat.idleAction === 'none' || cat.idleActionTimer <= 0) {
          pickNextIdleAction(cat, player);
        } else {
          cat.idleActionTimer -= dt;
        }

        if (cat.idleAction === 'wander') {
          const dxW = cat.wanderTargetX - cat.x;
          const dir: 1 | -1 = dxW >= 0 ? 1 : -1;
          if (
            Math.abs(dxW) > 5 &&
            hasGroundAhead(state.tiles, cat.x, cat.y, cat.w, cat.h, dir)
          ) {
            cat.facing = dir;
            cat.vx = dir * 56;
          } else {
            cat.vx = 0;
            if (cat.idleActionTimer < 0.7 && cat.onGround) {
              cat.vy = -115;
              cat.onGround = false;
            }
            cat.idleAction = 'loaf';
            cat.idleActionTimer = 3.8;
            cat.mood = 'cozy';
          }
        } else {
          cat.vx *= Math.max(0, 1 - dt * 14);
          if (Math.abs(cat.vx) < 3) cat.vx = 0;
          if (cat.idleAction === 'loaf' && cat.moodTimer <= 0) {
            cat.mood = 'cozy';
          }
        }
      }
    } else {
      // 5. Free-roam agile following
      cat.idleAction = 'none';
      if (cat.mood === 'cozy') cat.mood = 'calm';

      const targetX = lockedTarget
        ? lockedTarget.x - (lockedTarget.x > player.x ? 34 : -34)
        : player.x - player.facing * FOLLOW_DISTANCE;
      const targetY = lockedTarget ? lockedTarget.y : player.y + (player.h - cat.h);

      const dx = targetX - cat.x;
      const dy = targetY - cat.y;
      const distToPlayer = Math.hypot(player.x - cat.x, player.y - cat.y);

      if (distToPlayer > 175 && !lockedTarget) {
        cat.x = Math.max(4, player.x - player.facing * 22);
        cat.y = player.y - 6;
        cat.vx = 0;
        cat.vy = -70;
      } else {
        if (Math.abs(dx) > 6) {
          const dir: 1 | -1 = dx > 0 ? 1 : -1;
          cat.facing = dir;
          const speedBoost = distToPlayer > 68 || lockedTarget ? 1.3 : 1.0;
          const desiredVx = dir * Math.min(CAT_SPEED * speedBoost, Math.abs(dx) * 5.5);
          cat.vx += (desiredVx - cat.vx) * Math.min(1, dt * 11);
        } else {
          cat.vx *= Math.max(0, 1 - dt * 14);
          if (Math.abs(cat.vx) < 4) cat.vx = 0;
          cat.facing = lockedTarget
            ? lockedTarget.x >= cat.x
              ? 1
              : -1
            : player.facing;
        }

        const movingDir: 1 | -1 = cat.vx >= 0 ? 1 : -1;
        const pitAhead =
          Math.abs(cat.vx) > 20 &&
          !hasGroundAhead(state.tiles, cat.x, cat.y, cat.w, cat.h, movingDir);
        if (cat.onGround && (dy < -18 || pitAhead)) {
          cat.vy = CAT_JUMP_VELOCITY;
          cat.onGround = false;
        }
      }
    }
  }

  const maxX =
    level.sealPedestalTileX && !state.sealUnlocked
      ? level.sealPedestalTileX * TILE_SIZE
      : level.widthTiles * TILE_SIZE;
  const moveRes = moveAndCollide(cat, state.tiles, dt, true, 0, maxX, state.movingPlatforms);
  if ((moveRes.hitWallLeft || moveRes.hitWallRight) && cat.onGround && cat.idleAction === 'none') {
    cat.vy = CAT_JUMP_VELOCITY * 0.92;
    cat.onGround = false;
  }

  if (moveRes.inWater || moveRes.inLava || cat.y > level.heightTiles * TILE_SIZE + 24) {
    cat.x = player.x - player.facing * 18;
    cat.y = player.y - 8;
    cat.vx = 0;
    cat.vy = -120;
  }
}
