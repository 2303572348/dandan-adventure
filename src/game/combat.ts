import { hasBlessing, openBlessingDraft } from './blessings';
import { rectsOverlap } from './physics';
import { attackingGuardian, catchWithScarf, crackWard, wardFloor, type HitSource } from './guardians';
import {
  evaluateAchievements,
  getWeaponDisplayName,
  JETT_ULTIMATES,
  syncStateToSave,
} from './saveSystem';
import {
  BOSS_PHASE2_DIALOGUE,
  BOSS_PHASE3_DIALOGUE,
  WEAPON_CATALOG,
} from './story';
import {
  ATTACK_ACTIVE_END,
  ATTACK_ACTIVE_START,
  ATTACK_DURATION,
  COMBO_COUNTER_DECAY,
  COMBO_RESET_WINDOW,
  COUNTER_WINDOW,
  DASH_DURATION,
  EnemyKind,
  EnemyState,
  GameAudioEvents,
  GameState,
  InputSnapshot,
  MushroomKind,
  PLAYER_INVULN_TIME,
  PlayerState,
  Rect,
  TILE_SIZE,
  WeaponKind,
  WORLD_VIEW_W,
} from './types';

export function isBossKind(kind: EnemyKind): boolean {
  return (
    kind === 'rock_golem' ||
    kind === 'boss_slime' ||
    kind === 'boss_scarecrow' ||
    kind === 'boss_crab' ||
    kind === 'boss_mushroom' ||
    kind === 'boss_lava_lizard'
  );
}

export function getActiveWeapon(player: PlayerState): WeaponKind {
  return player.weapons[player.activeSlot] ?? player.weapons[0];
}

export function addBondEnergy(state: GameState, rawAmount: number): number {
  const { player, cat } = state;
  if (player.ultimateActiveTimer > 0) return 0;
  const affMul = 1 + (cat.affinityLevel - 1) * 0.12;
  const blessMul = hasBlessing(state, 'bond_surge') ? 1.6 : 1.0;
  const before = player.bondEnergy;
  player.bondEnergy = Math.min(100, Math.round(player.bondEnergy + rawAmount * affMul * blessMul));
  return player.bondEnergy - before;
}

export function selectWeaponSlot(
  state: GameState,
  slot: 0 | 1,
  audio: GameAudioEvents
): boolean {
  const { player } = state;
  if (!player.weapons[slot] || player.activeSlot === slot) return false;
  player.activeSlot = slot;
  syncStateToSave(state);
  const wk = getActiveWeapon(player);
  const name = getWeaponDisplayName(wk, player.weaponLevels[wk] ?? 1);
  audio.switchWeapon = true;
  state.floatingTexts.push({
    x: player.x + player.w * 0.5,
    y: player.y - 10,
    vy: -24,
    text: `切换: ${name}`,
    color: '#ffe89c',
    life: 0.72,
    maxLife: 0.72,
  });
  return true;
}

export function toggleWeaponSlot(state: GameState, audio: GameAudioEvents): boolean {
  const { player } = state;
  if (player.weapons[1] === null) {
    state.floatingTexts.push({
      x: player.x + player.w * 0.5,
      y: player.y - 10,
      vy: -22,
      text: '副手空着，探索或在农舍装备第二把武器吧!',
      color: '#f5dba0',
      life: 0.75,
      maxLife: 0.75,
    });
    return false;
  }
  const nextSlot: 0 | 1 = player.activeSlot === 0 ? 1 : 0;
  return selectWeaponSlot(state, nextSlot, audio);
}

export function registerComboHit(state: GameState): void {
  const p = state.player;
  p.comboCount += 1;
  p.comboDecayTimer = COMBO_COUNTER_DECAY;
  if (p.comboCount > p.bestCombo) {
    p.bestCombo = p.comboCount;
  }
  if (p.bestCombo > state.saveData.stats.bestCombo) {
    state.saveData.stats.bestCombo = p.bestCombo;
  }
}

export function triggerBondUltimate(
  state: GameState,
  audio: GameAudioEvents
): boolean {
  const { player } = state;
  if (player.bondEnergy < 100 || player.ultimateActiveTimer > 0) return false;

  player.bondEnergy = 0;
  player.ultimateKind = state.saveData.equippedUltimate;
  player.guardTimer = 0;
  player.ultimateCutinTimer = 0.45;
  player.ultimateActiveTimer = 1.2;
  player.ultimateTickTimer = 0;
  player.invulnTimer = Math.max(player.invulnTimer, 2.0);
  player.attackSwingId += 1;
  state.saveData.stats.ultimatesUsed += 1;
  state.saveData.jettAffinityXp += 8;

  state.shakeTimer = 0.45;
  state.shakeIntensity = 5.0;
  audio.ultimateCast = true;

  const meta = JETT_ULTIMATES[player.ultimateKind];
  state.floatingTexts.push({
    x: player.x + player.w * 0.5,
    y: player.y - 22,
    vy: -20,
    text: `✦ 人猫合体奥义 · ${meta.name}! ✦`,
    color: '#8cf7ff',
    size: 20,
    life: 1.5,
    maxLife: 1.5,
  });

  for (let i = 0; i < 28; i++) {
    const a = (Math.PI * 2 * i) / 28;
    const spd = 60 + Math.random() * 120;
    state.particles.push({
      x: player.x + player.w * 0.5,
      y: player.y + player.h * 0.5,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      size: i % 2 === 0 ? 3 : 2,
      color: i % 2 === 0 ? '#7ef2ff' : '#ffe46b',
      life: 0.6,
      maxLife: 0.6,
      gravity: 40,
      glow: true,
    });
  }

  evaluateAchievements(state, audio);
  return true;
}

export function updateBondUltimate(
  state: GameState,
  input: InputSnapshot,
  dt: number,
  audio: GameAudioEvents
): void {
  const { player } = state;
  if (player.ultimateCutinTimer > 0) {
    player.ultimateCutinTimer = Math.max(0, player.ultimateCutinTimer - dt);
  }
  if (player.ultimateActiveTimer <= 0) return;

  player.ultimateActiveTimer = Math.max(0, player.ultimateActiveTimer - dt);
  player.ultimateTickTimer -= dt;

  if (player.ultimateKind === 'whirlwind') {
    // Invincible cyan-gold human-cat spinning cyclone!
    if (input.left) player.facing = -1;
    else if (input.right) player.facing = 1;
    player.vx = player.facing * 265;
    player.vy = Math.min(player.vy, 0);

    if (Math.floor(state.elapsedTime * 50) % 2 === 0) {
      player.dashAfterimages.push({
        x: player.x,
        y: player.y,
        facing: player.facing,
        life: 0.22,
        maxLife: 0.22,
      });
    }

    if (player.ultimateTickTimer <= 0) {
      player.ultimateTickTimer = 0.14;
      state.slashes.push({
        x: player.x + player.w * 0.5,
        y: player.y + player.h * 0.5,
        facing: player.facing,
        life: 0.16,
        maxLife: 0.16,
        isFinisher: true,
      });
      const hitBox: Rect = {
        x: player.x - 28,
        y: player.y - 20,
        w: player.w + 56,
        h: player.h + 36,
      };
      for (const enemy of state.enemies) {
        if (!enemy.alive) continue;
        if (isBossKind(enemy.kind) && !state.bossTriggered) continue;
        if (rectsOverlap(hitBox, enemy)) {
          damageEnemy(state, enemy, 4, player.facing, null, audio, true, false, true);
        }
      }
      // Clear enemy bullets touched by whirlwind!
      for (const proj of state.projectiles) {
        if (!proj.fromEnemy) continue;
        if (
          proj.x >= hitBox.x &&
          proj.x <= hitBox.x + hitBox.w &&
          proj.y >= hitBox.y &&
          proj.y <= hitBox.y + hitBox.h
        ) {
          proj.life = 0;
        }
      }
    }
  } else {
    // Cat-Paw Meteor Rain: 10 glowing skyward meteors blast across the viewport!
    if (player.ultimateTickTimer <= 0) {
      player.ultimateTickTimer = 0.11;
      const aliveTargets = state.enemies.filter(
        (e) => e.alive && (!isBossKind(e.kind) || state.bossTriggered)
      );
      let dropX = state.cameraX + 40 + Math.random() * (WORLD_VIEW_W - 80);
      if (aliveTargets.length > 0 && Math.random() < 0.72) {
        const pick = aliveTargets[Math.floor(Math.random() * aliveTargets.length)];
        dropX = pick.x + pick.w * 0.5 + (Math.random() - 0.5) * 24;
      }
      state.projectiles.push({
        id: state.nextEntityId++,
        kind: 'cat_meteor',
        x: dropX - player.facing * 48,
        y: state.cameraY - 12,
        vx: player.facing * 95,
        vy: 310,
        radius: 9,
        fromEnemy: false,
        damage: 5,
        life: 1.4,
        maxLife: 1.4,
        color: '#ffe46b',
        deflected: false,
        pierceLeft: 2,
        bouncesLeft: 0,
        explosiveRadius: 38,
        stunDuration: 1.5,
        hitEnemyIds: [],
      });
    }
  }
}

function maybeFireStarEcho(state: GameState, startX: number, startY: number): void {
  if (!hasBlessing(state, 'star_echo')) return;
  state.projectiles.push({
    id: state.nextEntityId++,
    kind: 'star',
    x: startX,
    y: startY - 4,
    vx: state.player.facing * 205,
    vy: -24,
    radius: 4,
    fromEnemy: false,
    damage: 2,
    life: 1.35,
    maxLife: 1.35,
    color: '#d49cff',
    deflected: false,
    pierceLeft: 1,
    bouncesLeft: 0,
    hitEnemyIds: [],
    homing: true,
  });
}

export function triggerPlayerAttack(
  player: PlayerState,
  state: GameState,
  downHeld: boolean,
  audio: GameAudioEvents
): boolean {
  if (player.attackCooldown > 0) return false;

  const weapon = getActiveWeapon(player);
  const wLv = player.weaponLevels[weapon] ?? 1;
  const cdMul = player.attackSpeedBuffTimer > 0 ? 0.5 : 1.0;

  // Air Down-Slash Pogo (when airborne & holding Down with melee sword/hammer!)
  if (!player.onGround && downHeld && (weapon === 'sword' || weapon === 'hammer')) {
    const feet = player.y + player.h;
    if (state.bossTriggered && state.enemies.some((enemy) =>
      enemy.alive && enemy.kind === 'boss_lava_lizard' &&
      (enemy.state === 'recover' || enemy.state === 'staggered') &&
      feet >= enemy.y - 60 && feet <= enemy.y + 9 &&
      Math.abs(player.x + player.w / 2 - enemy.x - enemy.w / 2) <= enemy.w / 2 + 6
    )) {
      player.vy = Math.max(190, player.vy);
    }
    player.isDownSlash = true;
    player.attackTimer = ATTACK_DURATION;
    player.attackCooldown = 0.24 * cdMul;
    player.attackSwingId += 1;
    state.slashes.push({
      x: player.x + player.w * 0.5,
      y: player.y + player.h + 7,
      facing: player.facing,
      life: 0.16,
      maxLife: 0.16,
      isDownSlash: true,
      isHammer: weapon === 'hammer',
    });
    audio.slash = true;
    return true;
  }

  player.isDownSlash = false;

  if (weapon === 'sword') {
    if (player.meleeComboWindow > 0) {
      player.meleeComboStep = player.meleeComboStep === 1 ? 2 : player.meleeComboStep === 2 ? 3 : 1;
    } else {
      player.meleeComboStep = 1;
    }
    const isFinisher = player.meleeComboStep === 3;
    player.meleeComboWindow = isFinisher ? 0 : COMBO_RESET_WINDOW;
    player.attackTimer = (isFinisher ? 0.26 : ATTACK_DURATION) * (player.attackSpeedBuffTimer > 0 ? 0.78 : 1);
    player.attackCooldown = (isFinisher ? 0.32 : 0.2) * cdMul;
    player.attackSwingId += 1;

    player.vx += player.facing * (isFinisher ? 68 : 34);

    const slashX = player.facing > 0 ? player.x + player.w + (isFinisher ? 11 : 8) : player.x - (isFinisher ? 11 : 8);
    const slashY = player.y + player.h * 0.45;
    state.slashes.push({
      x: slashX,
      y: slashY,
      facing: player.facing,
      life: isFinisher ? 0.22 : 0.16,
      maxLife: isFinisher ? 0.22 : 0.16,
      isFinisher: isFinisher || wLv >= 3,
    });

    // Combo 3 finisher fires crescent wave; Lv.3 (晨曦烈焰剑) fires blazing wave on EVERY combo hit!
    if (isFinisher || wLv >= 3) {
      state.projectiles.push({
        id: state.nextEntityId++,
        kind: 'shockwave',
        x: slashX,
        y: slashY,
        vx: player.facing * (wLv >= 3 ? 255 : 230),
        vy: 0,
        radius: isFinisher ? 7 : 6,
        fromEnemy: false,
        damage: isFinisher ? (wLv >= 2 ? 4 : 3) : 2,
        life: wLv >= 3 ? 0.34 : 0.28,
        maxLife: wLv >= 3 ? 0.34 : 0.28,
        color: wLv >= 3 ? '#ff7b29' : '#ffe46b',
        deflected: false,
        pierceLeft: wLv >= 3 ? 3 : 2,
        bouncesLeft: 0,
        hitEnemyIds: [],
      });
    }
    if (isFinisher) {
      audio.slashFinisher = true;
    } else {
      audio.slash = true;
    }
    return true;
  }

  if (weapon === 'hammer') {
    if (player.meleeComboWindow > 0) {
      player.meleeComboStep = player.meleeComboStep === 1 ? 2 : player.meleeComboStep === 2 ? 3 : 1;
    } else {
      player.meleeComboStep = 1;
    }
    const isFinisher = player.meleeComboStep === 3;
    player.meleeComboWindow = isFinisher ? 0 : 0.85;
    player.attackTimer = 0.24 * (player.attackSpeedBuffTimer > 0 ? 0.8 : 1);
    player.attackCooldown = (isFinisher ? 0.44 : 0.34) * cdMul;
    player.attackSwingId += 1;

    const slashX = player.facing > 0 ? player.x + player.w + 11 : player.x - 11;
    const slashY = player.y + player.h * 0.5;
    state.slashes.push({
      x: slashX,
      y: slashY,
      facing: player.facing,
      life: 0.22,
      maxLife: 0.22,
      isFinisher,
      isHammer: true,
    });
    if (player.onGround) {
      state.shakeTimer = Math.max(state.shakeTimer, 0.16);
      state.shakeIntensity = Math.max(state.shakeIntensity, isFinisher || wLv >= 3 ? 4.6 : 2.8);
      const dirs: Array<1 | -1> = wLv >= 3 ? [1, -1] : [player.facing];
      for (const d of dirs) {
        state.projectiles.push({
          id: state.nextEntityId++,
          kind: 'shockwave',
          x: d > 0 ? player.x + player.w + 8 : player.x - 8,
          y: player.y + player.h - 4,
          vx: d * (wLv >= 2 ? 200 : 175),
          vy: 0,
          radius: wLv >= 3 ? 8 : 6,
          fromEnemy: false,
          damage: (isFinisher ? 4 : 2) + (wLv - 1),
          life: wLv >= 3 ? 0.55 : 0.42,
          maxLife: wLv >= 3 ? 0.55 : 0.42,
          color: '#ffb84d',
          deflected: false,
          pierceLeft: wLv >= 3 ? 5 : 3,
          bouncesLeft: 0,
          stunDuration: wLv >= 3 ? 2.5 : 1.3,
          hitEnemyIds: [],
        });
      }
    }
    audio.hammerSlam = true;
    return true;
  }

  if (weapon === 'slingshot') {
    player.attackTimer = 0.14;
    player.attackCooldown = 0.24 * cdMul;
    const startX = player.facing > 0 ? player.x + player.w + 3 : player.x - 3;
    const startY = player.y + 8;
    const vys = wLv >= 3 ? [-52, -14, 24] : wLv === 2 ? [-32, 6] : [-14];
    for (const vy of vys) {
      state.projectiles.push({
        id: state.nextEntityId++,
        kind: 'acorn',
        x: startX,
        y: startY,
        vx: player.facing * 295,
        vy,
        radius: 3.5,
        fromEnemy: false,
        damage: wLv >= 2 ? 3 : 2,
        life: 1.35,
        maxLife: 1.35,
        color: '#e69f4c',
        deflected: false,
        pierceLeft: 0,
        bouncesLeft: wLv >= 3 ? 3 : 2,
        hitEnemyIds: [],
      });
    }
    maybeFireStarEcho(state, startX, startY);
    audio.shootSlingshot = true;
    return true;
  }

  if (weapon === 'boomerang') {
    player.attackTimer = 0.16;
    player.attackCooldown = (wLv >= 3 ? 0.36 : 0.42) * cdMul;
    const startX = player.facing > 0 ? player.x + player.w + 4 : player.x - 4;
    const startY = player.y + 8;
    const vys = wLv >= 3 ? [-26, 16] : [-6];
    for (const vy of vys) {
      state.projectiles.push({
        id: state.nextEntityId++,
        kind: 'boomerang',
        x: startX,
        y: startY,
        vx: player.facing * (wLv >= 2 ? 285 : 255),
        vy,
        radius: 6,
        fromEnemy: false,
        damage: wLv >= 2 ? 3 : 2,
        life: wLv >= 2 ? 1.45 : 1.3,
        maxLife: wLv >= 2 ? 1.45 : 1.3,
        color: '#ffd852',
        deflected: false,
        pierceLeft: 99,
        bouncesLeft: 0,
        returning: false,
        spinAngle: 0,
        hitEnemyIds: [],
      });
    }
    maybeFireStarEcho(state, startX, startY);
    audio.throwBoomerang = true;
    return true;
  }

  if (weapon === 'pumpkin') {
    player.attackTimer = 0.18;
    player.attackCooldown = 0.48 * cdMul;
    const startX = player.facing > 0 ? player.x + player.w + 4 : player.x - 4;
    const startY = player.y + 6;
    state.projectiles.push({
      id: state.nextEntityId++,
      kind: 'pumpkin',
      x: startX,
      y: startY,
      vx: player.facing * 210,
      vy: -145,
      radius: 5.5,
      fromEnemy: false,
      damage: wLv >= 2 ? 5 : 4,
      life: 1.6,
      maxLife: 1.6,
      color: '#ff7326',
      deflected: false,
      pierceLeft: 0,
      bouncesLeft: 0,
      explosiveRadius: wLv >= 2 ? 58 : 44,
      isMiniPumpkin: false,
      hitEnemyIds: [],
    });
    maybeFireStarEcho(state, startX, startY);
    audio.pumpkinShoot = true;
    return true;
  }

  // Starlight Wand (Lv.1: 1 star, Lv.2: 2 stars, Lv.3: 3 Galaxy Stars!)
  player.attackTimer = 0.16;
  player.attackCooldown = 0.38 * cdMul;
  const startX = player.facing > 0 ? player.x + player.w + 4 : player.x - 4;
  const startY = player.y + 8;
  const starVys = wLv >= 3 ? [-62, 0, 62] : wLv === 2 ? [-38, 38] : [0];
  for (const vy of starVys) {
    state.projectiles.push({
      id: state.nextEntityId++,
      kind: 'star',
      x: startX,
      y: startY,
      vx: player.facing * 218,
      vy,
      radius: 5,
      fromEnemy: false,
      damage: 3,
      life: 1.75,
      maxLife: 1.75,
      color: wLv >= 3 ? '#c7f5ff' : '#ffe875',
      deflected: false,
      pierceLeft: wLv >= 3 ? 3 : 2,
      bouncesLeft: 0,
      hitEnemyIds: [],
      homing: true,
    });
  }
  maybeFireStarEcho(state, startX, startY);
  audio.castWand = true;
  return true;
}

export function getPlayerAttackHitbox(player: PlayerState, state?: GameState): Rect | null {
  const weapon = getActiveWeapon(player);
  if ((weapon !== 'sword' && weapon !== 'hammer') || player.attackTimer <= 0) {
    return null;
  }
  const giant = state && hasBlessing(state, 'giant_blade') && player.comboCount >= 5 ? 1.45 : 1.0;
  const wLv = player.weaponLevels[weapon] ?? 1;
  const lvScale = wLv >= 2 ? 1.15 : 1.0;

  if (player.isDownSlash) {
    const w = Math.round((player.w + 14) * giant);
    return {
      x: player.x - Math.round((w - player.w) * 0.5),
      y: player.y + player.h - 2,
      w,
      h: Math.round(22 * giant),
    };
  }
  const activeDuration = ATTACK_DURATION;
  const elapsed = activeDuration - player.attackTimer;
  if (elapsed < ATTACK_ACTIVE_START * 0.7 || elapsed > ATTACK_ACTIVE_END + 0.04) {
    return null;
  }
  const isHammer = weapon === 'hammer';
  const isFinisher = player.meleeComboStep === 3;
  const reachW = Math.round((isHammer ? 36 : isFinisher ? 34 : 28) * giant * lvScale);
  const reachH = Math.round((isHammer ? 28 : isFinisher ? 26 : 22) * giant);
  const x = player.facing > 0 ? player.x + player.w - 4 : player.x - reachW + 4;
  const y = player.y - (isHammer ? 6 : 3) - Math.round((reachH - 22) * 0.4);
  return { x, y, w: reachW, h: reachH };
}

export function triggerPumpkinExplosion(
  state: GameState,
  x: number,
  y: number,
  radius: number,
  damage: number,
  audio: GameAudioEvents,
  spawnClusters = false,
  stunDuration = 0
): void {
  audio.explosion = true;
  state.shakeTimer = Math.max(state.shakeTimer, 0.22);
  state.shakeIntensity = Math.max(state.shakeIntensity, 4.2);

  for (let i = 0; i < 24; i++) {
    const a = (Math.PI * 2 * i) / 24 + Math.random() * 0.2;
    const spd = 45 + Math.random() * 110;
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 35,
      size: i % 2 === 0 ? 3 : 2,
      color: i % 3 === 0 ? '#fff5a8' : i % 2 === 0 ? '#ff8b2b' : '#e83f2e',
      life: 0.4 + Math.random() * 0.25,
      maxLife: 0.65,
      gravity: 160,
      glow: true,
    });
  }

  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;
    if (isBossKind(enemy.kind) && !state.bossTriggered) continue;
    const ex = enemy.x + enemy.w * 0.5;
    const ey = enemy.y + enemy.h * 0.5;
    if (Math.hypot(ex - x, ey - y) <= radius + enemy.w * 0.4) {
      const dir: 1 | -1 = ex >= x ? 1 : -1;
      damageEnemy(state, enemy, damage, dir, null, audio, true, stunDuration > 0, false, stunDuration);
    }
  }

  // Lv.3 子母南瓜炮: burst into 3 bouncing mini cluster pumpkins!
  if (spawnClusters) {
    for (const vx of [-115, 0, 115]) {
      state.projectiles.push({
        id: state.nextEntityId++,
        kind: 'pumpkin',
        x,
        y: y - 6,
        vx,
        vy: -160 - Math.random() * 35,
        radius: 4,
        fromEnemy: false,
        damage: 3,
        life: 0.85,
        maxLife: 0.85,
        color: '#ffb03b',
        deflected: false,
        pierceLeft: 0,
        bouncesLeft: 0,
        explosiveRadius: 34,
        isMiniPumpkin: true,
        hitEnemyIds: [],
      });
    }
  }
}

function handleBossPhaseTransition(
  state: GameState,
  boss: EnemyState,
  audio: GameAudioEvents
): void {
  if (boss.phase < 3) {
    boss.ward = 2;
    // The outgoing attack and its summons must not hit during the next
    // transformation, including on the very frame the last blow landed.
    state.enemies = state.enemies.filter(enemy => enemy.encounterBossId !== boss.id);
    state.player.invulnTimer = Math.max(state.player.invulnTimer, .65);
  }
  if (boss.phase === 1) {
    boss.phase = 2;
    boss.maxHp = 28;
    boss.hp = 28;
    boss.state = 'recover';
    boss.stateTimer = 0.65;
    boss.finalAttack = undefined;
    boss.vx = 0;
    boss.vy = -120;
    state.projectiles = state.projectiles.filter((p) => !p.fromEnemy);
    state.shakeTimer = 0.45;
    state.shakeIntensity = 5.0;
    audio.bossTransform = true;

    for (let i = 0; i < 24; i++) {
      const a = (Math.PI * 2 * i) / 24;
      state.particles.push({
        x: boss.x + boss.w * 0.5,
        y: boss.y + boss.h * 0.5,
        vx: Math.cos(a) * (60 + Math.random() * 80),
        vy: Math.sin(a) * (60 + Math.random() * 80) - 25,
        size: 3,
        color: i % 2 === 0 ? '#c77dff' : '#ffe066',
        life: 0.65,
        maxLife: 0.65,
        gravity: 160,
        glow: true,
      });
    }

    if (!state.isBossRush) {
      state.dialogueQueue.push(...BOSS_PHASE2_DIALOGUE);
      state.dialogueCharCount = 0;
    }
    return;
  }

  if (boss.phase === 2) {
    boss.phase = 3;
    boss.maxHp = 34;
    boss.hp = 34;
    boss.state = 'hover_cast';
    boss.stateTimer = 1.0;
    boss.finalAttack = undefined;
    boss.vx = 0;
    boss.vy = -140;
    state.projectiles = state.projectiles.filter((p) => !p.fromEnemy);
    state.shakeTimer = 0.55;
    state.shakeIntensity = 6.0;
    audio.bossTransform = true;

    const arenaStart = state.level.bossArenaStartTileX ?? 192;
    state.mushrooms.push(
      {
        id: state.nextEntityId++,
        kind: 'glow',
        x: (arenaStart + 8) * TILE_SIZE + 1,
        y: 12 * TILE_SIZE - 14,
        w: 14,
        h: 14,
        bobPhase: 0,
        collected: false,
        encounterBossId: boss.id,
      },
      {
        id: state.nextEntityId++,
        kind: 'golden',
        x: (arenaStart + 28) * TILE_SIZE + 1,
        y: 12 * TILE_SIZE - 14,
        w: 14,
        h: 14,
        bobPhase: 1.5,
        collected: false,
        encounterBossId: boss.id,
      }
    );

    if (!state.isBossRush) {
      state.dialogueQueue.push(...BOSS_PHASE3_DIALOGUE);
      state.dialogueCharCount = 0;
    }
    return;
  }

  // Phase 3 defeated!
  boss.alive = false;
  state.player.score += boss.scoreValue;
  const coinReward = hasBlessing(state, 'gold_magnet') ? 160 : 80;
  state.player.coins += coinReward;
  state.player.defeatedCount += 1;
  state.saveData.stats.totalKills += 1;
  state.saveData.stats.bossesDefeated += 1;
  state.projectiles = [];
  state.enemies = state.enemies.filter((enemy) => enemy.encounterBossId !== boss.id);
  state.hitStopTimer = 0.14;
  state.shakeTimer = 0.5;
  state.shakeIntensity = 6.0;
  audio.enemyDefeated = true;

  for (let i = 0; i < 42; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = 45 + Math.random() * 145;
    state.particles.push({
      x: boss.x + boss.w * 0.5,
      y: boss.y + boss.h * 0.5,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 50,
      size: 2 + (i % 3),
      color: i % 3 === 0 ? '#ffd95b' : i % 3 === 1 ? '#9ef7ff' : '#ff94b8',
      life: 0.65 + Math.random() * 0.45,
      maxLife: 1.1,
      gravity: 160,
      glow: true,
    });
  }

  if (state.isBossRush) {
    evaluateAchievements(state, audio);
    return;
  }

  evaluateAchievements(state, audio);
  if (state.xiaoJingPos) {
    state.bossTriggered = false;
    state.xiaoJingRescueReady = true;
  }
}

const RANDOM_ELITE_DROPS: WeaponKind[] = [
  'slingshot',
  'boomerang',
  'wand',
  'hammer',
  'pumpkin',
];

export function damageEnemy(
  state: GameState,
  enemy: EnemyState,
  baseDamage: number,
  knockDir: 1 | -1,
  swingId: number | null,
  audio: GameAudioEvents,
  isCrit = false,
  applyStun = false,
  isUltimateOrFinisher = false,
  customStunDuration = 1.25
): boolean {
  if (!enemy.alive) return false;
  if (enemy.kind === 'rock_golem' && !state.bossTriggered) return false;
  if (swingId !== null && enemy.lastHitSwingId === swingId) return false;

  if (swingId !== null) {
    enemy.lastHitSwingId = swingId;
  }

  const guardedByClaws = enemy.kind === 'boss_crab' && enemy.state !== 'staggered' && knockDir !== enemy.facing;
  const floor = wardFloor(enemy);
  const starBlock = floor > 0 && enemy.hp <= floor;
  if ((enemy.kind === 'boss_scarecrow' && enemy.state !== 'recover') || guardedByClaws || starBlock) {
    if (enemy.hitFlashTimer <= 0) {
      enemy.hitFlashTimer = 0.16;
      audio.armorBlock = true;
      state.floatingTexts.push({
        x: enemy.x + enemy.w / 2,
        y: enemy.y - 5,
        vy: -31,
        text: starBlock ? '星盾' : guardedByClaws ? '钳盾挡住了' : '护甲',
        color: '#d8e8ef',
        size: 14,
        life: 0.45,
        maxLife: 0.45,
      });
    }
    return false;
  }

  registerComboHit(state);

  // Blessing: 致命韵律 (every 4th combo hit is a guaranteed crit +2 dmg!)
  let finalCrit = isCrit;
  let bonus = 0;
  if (hasBlessing(state, 'crit_master') && state.player.comboCount % 4 === 0) {
    finalCrit = true;
    bonus += 2;
  }
  if (state.player.comboCount >= 6 && finalCrit) {
    bonus += 1;
  }
  const exposedCore = enemy.kind === 'rock_golem' && enemy.state === 'staggered';
  const crystalArmor = enemy.kind === 'rock_golem' && !exposedCore &&
    (enemy.state !== 'recover' || enemy.golemAttack?.kind === 'boulder');
  const hotArmor = enemy.kind === 'boss_lava_lizard' && enemy.state !== 'staggered';
  const rawDamage = baseDamage + bonus;
  const adjusted = crystalArmor || hotArmor
    ? Math.max(1, Math.floor(rawDamage * (hotArmor && enemy.state === 'recover' ? 0.62 : 0.35)))
    : exposedCore ? Math.ceil(rawDamage * 1.75) : rawDamage;
  const damage = floor > 0 ? Math.min(enemy.hp - floor, adjusted) : adjusted;

  // Charge Human-Cat Bond Energy!
  addBondEnergy(state, crystalArmor || hotArmor ? 2 : finalCrit ? 7 : 5);

  // Blessing: 生命草帽 (Vampiric heal on combo finisher / ultimate!)
  if (
    isUltimateOrFinisher &&
    hasBlessing(state, 'vamp_strawhat') &&
    state.player.vampHealCooldown <= 0 &&
    state.player.hp < state.player.maxHp
  ) {
    state.player.vampHealCooldown = 6.0;
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 1);
    state.floatingTexts.push({
      x: state.player.x + state.player.w * 0.5,
      y: state.player.y - 14,
      vy: -24,
      text: '生命草帽 +1 HP',
      color: '#ff96b8',
      size: 14,
      life: 0.85,
      maxLife: 0.85,
    });
  }

  enemy.hp -= damage;
  enemy.hitFlashTimer = 0.16;
  enemy.squashTimer = 0.16;
  if (applyStun && !isBossKind(enemy.kind)) {
    enemy.stunTimer = Math.max(enemy.stunTimer, customStunDuration);
  }

  const knockScale = isBossKind(enemy.kind)
    ? 0.22
    : finalCrit ? 1.35 : 1;
  if (
    enemy.kind !== 'boss_scarecrow' && enemy.kind !== 'boss_crab' && enemy.kind !== 'rock_golem' &&
    enemy.kind !== 'boss_lava_lizard' && enemy.kind !== 'boss_slime'
  ) {
    enemy.vx = knockDir * 145 * knockScale;
    if (
      enemy.kind !== 'crow' &&
      enemy.kind !== 'boss_mushroom'
    ) {
      enemy.vy = Math.min(enemy.vy, -105 * knockScale);
    }
  }

  state.floatingTexts.push({
    x: enemy.x + enemy.w * 0.5,
    y: enemy.y - 5,
    vy: finalCrit ? -46 : -36,
    text: crystalArmor ? `晶甲 -${damage}` : hotArmor ? `熔甲 -${damage}` :
      exposedCore ? `晶核 -${damage}` : finalCrit ? `暴击 -${damage}!` : `-${damage}`,
    color: crystalArmor ? '#c1e6ed' : exposedCore ? '#8ef5dc' : finalCrit ? '#ffdf59' : '#fff7cf',
    size: finalCrit ? 18 : 14,
    life: finalCrit ? 0.72 : 0.55,
    maxLife: finalCrit ? 0.72 : 0.55,
  });

  const sparkCount = finalCrit ? 12 : 7;
  for (let i = 0; i < sparkCount; i++) {
    const angle = (Math.PI * 2 * i) / sparkCount + (Math.random() - 0.5) * 0.5;
    const speed = (finalCrit ? 70 : 48) + Math.random() * 72;
    state.particles.push({
      x: enemy.x + enemy.w * 0.5,
      y: enemy.y + enemy.h * 0.5,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 22,
      size: i % 2 === 0 ? 3 : 2,
      color: finalCrit ? (i % 2 === 0 ? '#fff6bd' : '#ff9d3b') : i % 2 === 0 ? '#fff7cf' : '#f4b952',
      life: 0.26 + Math.random() * 0.16,
      maxLife: 0.42,
      gravity: 160,
      glow: finalCrit,
    });
  }

  if (enemy.hp <= 0) {
    if (enemy.kind === 'boss_slime') {
      handleBossPhaseTransition(state, enemy, audio);
      return true;
    }

    const isStageBoss = isBossKind(enemy.kind);
    enemy.alive = false;
    state.player.score += enemy.scoreValue;
    const baseCoins = isStageBoss ? 36 : enemy.isElite ? 12 : 5;
    const coinGain = hasBlessing(state, 'gold_magnet') ? baseCoins * 2 : baseCoins;
    state.player.coins += coinGain;
    state.player.defeatedCount += 1;
    state.saveData.stats.totalKills += 1;
    if (isStageBoss) state.saveData.stats.bossesDefeated += 1;

    state.hitStopTimer = Math.max(state.hitStopTimer, isStageBoss ? 0.12 : 0.05);
    state.shakeTimer = Math.max(state.shakeTimer, isStageBoss ? 0.36 : 0.16);
    state.shakeIntensity = Math.max(state.shakeIntensity, isStageBoss ? 5.2 : 3.2);
    audio.enemyDefeated = true;

    const burst = isStageBoss ? 32 : 14;
    for (let i = 0; i < burst; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 125;
      state.particles.push({
        x: enemy.x + enemy.w * 0.5,
        y: enemy.y + enemy.h * 0.5,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 45,
        size: 2 + (i % 3),
        color: isStageBoss
          ? i % 3 === 0
            ? '#ffe86b'
            : i % 2 === 0
              ? '#8cf7ff'
              : '#ff92b0'
          : i % 2 === 0
            ? '#a5e579'
            : '#fff3c4',
        life: 0.4 + Math.random() * 0.35,
        maxLife: 0.75,
        gravity: 240,
        glow: isStageBoss,
      });
    }

    // Blessing: 丰收背篓 (every 4 kills drops a random mushroom!)
    const harvestDrop: MushroomKind | undefined =
      hasBlessing(state, 'harvest_basket') && state.player.defeatedCount % 4 === 0
        ? (['red', 'glow', 'golden'][state.player.defeatedCount % 3] as MushroomKind)
        : undefined;

    const mushDrop = enemy.dropMushroom ?? harvestDrop;
    if (mushDrop) {
      state.mushrooms.push({
        id: state.nextEntityId++,
        kind: mushDrop,
        x: enemy.x + enemy.w * 0.5 - 7,
        y: enemy.y + enemy.h - 14,
        w: 14,
        h: 14,
        bobPhase: 0,
        collected: false,
        encounterBossId: enemy.encounterBossId,
      });
    }

    const droppedWeapon =
      enemy.dropWeapon ??
      (enemy.isElite && Math.random() < 0.28
        ? RANDOM_ELITE_DROPS[Math.floor(Math.random() * RANDOM_ELITE_DROPS.length)]
        : undefined);

    if (droppedWeapon) {
      state.weaponPedestals.push({
        id: state.nextEntityId++,
        weapon: droppedWeapon,
        x: enemy.x + enemy.w * 0.5 - 8,
        y: enemy.y + enemy.h - 16,
        w: 16,
        h: 16,
        bobPhase: 0,
        pickedUp: false,
      });
      state.floatingTexts.push({
        x: enemy.x + enemy.w * 0.5,
        y: enemy.y - 14,
        vy: -24,
        text: `✦ 掉落武器: ${WEAPON_CATALOG[droppedWeapon].name}! ✦`,
        color: '#ffe66b',
        size: 16,
        life: 1.3,
        maxLife: 1.3,
      });
    }

    // A returning wave or falling pumpkin must not kill the player on the
    // winning tick, even in the arena before the next wave can spawn.
    if (isStageBoss && state.level.stageBossKind === enemy.kind) {
      state.projectiles = state.projectiles.filter(proj => !proj.fromEnemy);
      state.player.guardTimer = 0;
    }
    if (isStageBoss && !state.isBossRush) {
      if (state.level.stageBossKind === enemy.kind) {
        state.bossTriggered = false;
      }
      state.floatingTexts.push({
        x: enemy.x + enemy.w * 0.5,
        y: enemy.y - 26,
        vy: -20,
        text: `★ 关底 Boss 击破！+${coinGain} 金币 ★`,
        color: '#ffe56b',
        size: 18,
        life: 1.6,
        maxLife: 1.6,
      });
      openBlessingDraft(state);
    }

    evaluateAchievements(state, audio);
  } else {
    state.hitStopTimer = Math.max(state.hitStopTimer, finalCrit ? 0.052 : 0.03);
    state.shakeTimer = Math.max(state.shakeTimer, finalCrit ? 0.14 : 0.08);
    state.shakeIntensity = Math.max(state.shakeIntensity, finalCrit ? 3.4 : 2.0);
    if (finalCrit) {
      audio.critHit = true;
    } else {
      audio.hitEnemy = true;
    }
  }

  return true;
}

export function triggerTotemRevive(
  state: GameState,
  audio: GameAudioEvents
): void {
  const player = state.player;
  player.hasTotem = false;
  player.hp = Math.max(7, Math.ceil(player.maxHp * 0.7));
  player.invulnTimer = 2.6;
  player.hurtTimer = 0;
  player.vy = -125;
  player.vx = 0;

  state.totemOverlayTimer = 1.45;
  state.hitStopTimer = 0.14;
  state.shakeTimer = 0.35;
  state.shakeIntensity = 4.5;
  state.cat.mood = 'love';
  state.cat.moodTimer = 1.8;
  audio.totemRevive = true;

  const hasNova = hasBlessing(state, 'totem_nova');
  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;
    const dx = enemy.x + enemy.w * 0.5 - (player.x + player.w * 0.5);
    const dy = enemy.y + enemy.h * 0.5 - (player.y + player.h * 0.5);
    const dist = Math.hypot(dx, dy);
    const dir: 1 | -1 = dx >= 0 ? 1 : -1;
    if (hasNova && dist < 380 && (!isBossKind(enemy.kind) || state.bossTriggered)) {
      damageEnemy(state, enemy, 8, dir, null, audio, true, true);
    } else if (dist < 120) {
      enemy.vx = dir * (isBossKind(enemy.kind) ? 90 : 185);
      if (enemy.kind !== 'crow') enemy.vy = -130;
    }
  }
  state.projectiles = state.projectiles.filter((p) => !p.fromEnemy);

  state.floatingTexts.push({
    x: player.x + player.w * 0.5,
    y: player.y - 12,
    vy: -26,
    text: hasNova ? '✦ 图腾圣爆复活! ✦' : '✦ 不死图腾复活! ✦',
    color: '#ffe86b',
    size: 18,
    life: 1.35,
    maxLife: 1.35,
  });

  for (let i = 0; i < 32; i++) {
    const a = (Math.PI * 2 * i) / 32;
    const spd = 45 + Math.random() * 115;
    state.particles.push({
      x: player.x + player.w * 0.5,
      y: player.y + player.h * 0.5,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 30,
      size: i % 2 === 0 ? 3 : 2,
      color: i % 3 === 0 ? '#ffe866' : i % 3 === 1 ? '#72f283' : '#fff9d6',
      life: 0.65 + Math.random() * 0.4,
      maxLife: 1.05,
      gravity: 120,
      glow: true,
    });
  }
}

export function damagePlayer(
  state: GameState,
  damage: number,
  sourceX: number,
  audio: GameAudioEvents,
  attacker?: HitSource,
): boolean {
  const player = state.player;
  if (attacker && catchWithScarf(state, attacker, audio)) {
    addBondEnergy(state, 18);
    return false;
  }
  // Count an actual incoming hit in the opening five ticks of a dash.
  // Falling into lava, touching spikes or chaining invulnerability never pays.
  if (attacker && player.dodgeAvailable && player.dashTimer >= DASH_DURATION - 5 / 60 - 1e-6 &&
      player.invulnTimer <= 0 && player.ultimateActiveTimer <= 0 && state.mode === 'playing' && !state.isHomestead) {
    player.dodgeAvailable = false;
    player.counterTimer = COUNTER_WINDOW;
    player.guardedCounter = false;
    player.counterTargetId = 'state' in attacker ? attacker.id : attacker.sourceId ?? null;
    player.attackCooldown = 0;
    player.invulnTimer = .24;
    const guardian = attackingGuardian(state, attacker);
    if (guardian) crackWard(state, guardian, audio);
    addBondEnergy(state, 15);
    state.hitStopTimer = Math.max(state.hitStopTimer, .055);
    audio.perfectDodge = true;
    const x = player.x + player.w / 2;
    const y = player.y + player.h / 2;
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      state.particles.push({
        x, y, vx: Math.cos(a) * 95, vy: Math.sin(a) * 78, gravity: 0,
        color: i % 2 ? '#ffdf77' : '#a1ffec', size: i % 3 ? 1.5 : 2, life: .3, maxLife: .3, glow: true,
      });
    }
    return false;
  }
  if (
    player.invulnTimer > 0 ||
    player.dashTimer > 0 ||
    player.ultimateActiveTimer > 0 ||
    state.mode !== 'playing' ||
    state.isHomestead
  ) {
    return false;
  }

  player.hp = Math.max(0, player.hp - damage);
  player.guardTimer = 0;
  player.guardedCounter = false;
  player.counterTimer = 0;
  player.counterTargetId = null;
  player.comboCount = 0;
  if (state.isBossRush) state.bossRushTookDamage = true;

  if (player.hp <= 0 && player.hasTotem) {
    triggerTotemRevive(state, audio);
    return true;
  }

  player.invulnTimer = hasBlessing(state, 'iron_shell') ? 1.6 : PLAYER_INVULN_TIME;
  player.hurtTimer = 0.28;
  const pushDir: 1 | -1 = player.x + player.w * 0.5 >= sourceX ? 1 : -1;
  player.vx = pushDir * 128;
  player.vy = -140;
  player.onGround = false;

  state.cat.mood = 'scared';
  state.cat.moodTimer = 1.0;
  state.cat.idleAction = 'none';

  state.hitStopTimer = Math.max(state.hitStopTimer, 0.05);
  state.shakeTimer = Math.max(state.shakeTimer, 0.2);
  state.shakeIntensity = Math.max(state.shakeIntensity, 3.6);
  audio.playerHurt = true;

  state.floatingTexts.push({
    x: player.x + player.w * 0.5,
    y: player.y - 4,
    vy: -34,
    text: `-${damage}`,
    color: '#ff6b6b',
    size: 16,
    life: 0.7,
    maxLife: 0.7,
  });

  for (let i = 0; i < 8; i++) {
    const angle = (Math.PI * 2 * i) / 8;
    state.particles.push({
      x: player.x + player.w * 0.5,
      y: player.y + player.h * 0.5,
      vx: Math.cos(angle) * 65,
      vy: Math.sin(angle) * 65 - 20,
      size: 2,
      color: i % 2 === 0 ? '#fff5df' : '#ff7b7b',
      life: 0.32,
      maxLife: 0.32,
      gravity: 190,
    });
  }

  if (player.hp <= 0) {
    state.mode = 'gameover';
    audio.gameover = true;
  }

  return true;
}

export function resolveCombat(state: GameState, audio: GameAudioEvents): void {
  const player = state.player;
  const weapon = getActiveWeapon(player);
  const wLv = player.weaponLevels[weapon] ?? 1;
  const attackBox = getPlayerAttackHitbox(player, state);

  // Blessing: 反击罡风 (Shield Dash slices enemies when dashing through them!)
  if (player.dashTimer > 0 && hasBlessing(state, 'shield_dash')) {
    for (const enemy of state.enemies) {
      if (!enemy.alive) continue;
      if (isBossKind(enemy.kind) && !state.bossTriggered) continue;
      if (rectsOverlap(player, enemy)) {
        damageEnemy(state, enemy, 3, player.facing, player.attackSwingId + 7777, audio, true, false);
      }
    }
  }

  // 1. Melee Weapon vs Enemies, Projectiles & Spike-Pipe Pogo!
  if (attackBox) {
    const isHammer = weapon === 'hammer';
    const isFinisher = !player.isDownSlash && player.meleeComboStep === 3;
    const giantBonus = hasBlessing(state, 'giant_blade') && player.comboCount >= 5 ? 1 : 0;
    const lvBonus = isHammer ? (wLv >= 2 ? 2 : 0) : wLv >= 2 ? 1 : 0;
    const meleeDmg =
      (isHammer ? (isFinisher ? 6 : 4) : isFinisher ? 4 : 2) + lvBonus + giantBonus;

    let hitSomethingBelow = false;
    let pogoLightningTarget: EnemyState | null = null;

    for (const enemy of state.enemies) {
      if (!enemy.alive) continue;
      if (isBossKind(enemy.kind) && !state.bossTriggered) continue;
      if (rectsOverlap(attackBox, enemy)) {
        const lizardBackCrit = player.isDownSlash && enemy.kind === 'boss_lava_lizard' &&
          (enemy.state === 'recover' || enemy.state === 'staggered') && player.y + player.h < enemy.y + 9 &&
          Math.abs(player.x + player.w / 2 - enemy.x - enemy.w / 2) < enemy.w / 2;
        const breaksBack = lizardBackCrit && enemy.state === 'recover' &&
          enemy.lastHitSwingId !== player.attackSwingId;
        if (breaksBack) {
          enemy.state = 'staggered';
          enemy.stateTimer = 2.15;
        }
        const hit = damageEnemy(
          state,
          enemy,
          meleeDmg + (lizardBackCrit ? 6 : 0),
          player.facing,
          player.attackSwingId,
          audio,
          isFinisher || lizardBackCrit,
          isHammer,
          isFinisher || lizardBackCrit,
          isHammer && wLv >= 3 ? 2.5 : 1.25
        );
        if (hit && player.isDownSlash) {
          hitSomethingBelow = true;
          pogoLightningTarget = enemy;
          if (lizardBackCrit) audio.lavaBackStrike = true;
        }
      }
    }

    // Air Down-Slash Pogo off Mario Spike Pipes!
    if (player.isDownSlash && player.pogoBouncedSwingId !== player.attackSwingId) {
      for (const sp of state.spikePipes) {
        const spikeTopRect: Rect = {
          x: sp.x - 2,
          y: sp.y - 10,
          w: sp.w + 4,
          h: 14,
        };
        if (rectsOverlap(attackBox, spikeTopRect)) {
          hitSomethingBelow = true;
          registerComboHit(state);
          break;
        }
      }
    }

    if (hitSomethingBelow && player.pogoBouncedSwingId !== player.attackSwingId) {
      player.pogoBouncedSwingId = player.attackSwingId;
      player.vy = -275;
      player.canAirDash = true;
      audio.pogoBounce = true;
      state.floatingTexts.push({
        x: player.x + player.w * 0.5,
        y: player.y + player.h,
        vy: -26,
        text: '弹跳下劈!',
        color: '#8cf7ff',
        size: 14,
        life: 0.5,
        maxLife: 0.5,
      });

      // Blessing: 雷霆下劈!
      if (hasBlessing(state, 'pogo_lightning') && pogoLightningTarget && pogoLightningTarget.alive) {
        audio.lightningStrike = true;
        damageEnemy(state, pogoLightningTarget, 3, player.facing, null, audio, true, true);
        for (let i = 0; i < 10; i++) {
          state.particles.push({
            x: pogoLightningTarget.x + pogoLightningTarget.w * 0.5 + (Math.random() - 0.5) * 10,
            y: pogoLightningTarget.y - i * 10,
            vx: (Math.random() - 0.5) * 35,
            vy: 20,
            size: 3,
            color: i % 2 === 0 ? '#7ef2ff' : '#ffffff',
            life: 0.25,
            maxLife: 0.25,
            gravity: 0,
            glow: true,
          });
        }
      }
    }

    // Deflect enemy projectiles
    for (const proj of state.projectiles) {
      if (!proj.fromEnemy || proj.deflected || proj.kind === 'spore_current' ||
          proj.kind === 'boulder' || proj.kind === 'stalactite' || proj.kind === 'magma_ball') continue;
      const isSeaWave = proj.kind === 'sea_wave';
      const extraReach = isSeaWave ? 8 : 0;
      const projRect: Rect = {
        x: proj.x - proj.radius - extraReach,
        y: proj.y - proj.radius,
        w: (proj.radius + extraReach) * 2,
        h: proj.radius * 2,
      };
      if (isSeaWave && (proj.x - player.x - player.w / 2) * player.facing < 0) continue;
      if (rectsOverlap(attackBox, projRect)) {
        proj.fromEnemy = false;
        proj.deflected = true;
        proj.vx = player.facing * 225;
        proj.vy = isSeaWave ? 0 : -22;
        proj.life = 1.4;
        proj.color = '#ffe57f';
        proj.damage = 4;
        audio.deflect = true;
        registerComboHit(state);
        addBondEnergy(state, 6);
        for (let i = -3; i <= 3; i++) {
          state.particles.push({
            x: proj.x - player.facing * proj.radius,
            y: proj.y,
            vx: player.facing * (120 - Math.abs(i) * 17),
            vy: i * 32,
            size: i === 0 ? 4 : 2,
            color: i === 0 ? '#fff9de' : '#ffe57f',
            life: 0.22,
            maxLife: 0.22,
            gravity: 65,
            glow: true,
          });
        }
        state.floatingTexts.push({
          x: proj.x,
          y: proj.y - 6,
          vy: -26,
          text: '弹反!',
          color: '#ffe57f',
          size: 15,
          life: 0.55,
          maxLife: 0.55,
        });
      }
    }
  }

  // 2. Player ranged & deflected projectiles vs Enemies
  for (const proj of state.projectiles) {
    if (proj.fromEnemy || proj.life <= 0) continue;
    const projRect: Rect = {
      x: proj.x - proj.radius,
      y: proj.y - proj.radius,
      w: proj.radius * 2,
      h: proj.radius * 2,
    };
    for (const enemy of state.enemies) {
      if (!enemy.alive) continue;
      if (isBossKind(enemy.kind) && !state.bossTriggered) continue;
      if (proj.hitEnemyIds.includes(enemy.id)) continue;
      if (rectsOverlap(projRect, enemy)) {
        if (proj.explosiveRadius) {
          const spawnClusters =
            proj.kind === 'pumpkin' &&
            !proj.isMiniPumpkin &&
            (player.weaponLevels.pumpkin ?? 1) >= 3;
          triggerPumpkinExplosion(
            state,
            proj.x,
            proj.y,
            proj.explosiveRadius,
            proj.damage,
            audio,
            spawnClusters,
            proj.stunDuration ?? 0
          );
          proj.life = 0;
          break;
        }

        const dir: 1 | -1 = proj.vx >= 0 ? 1 : -1;
        const isHammerWave = proj.kind === 'shockwave' && proj.color === '#ffb84d';
        if (proj.deflected && isBossKind(enemy.kind)) crackWard(state, enemy, audio, true);
        if (enemy.kind === 'boss_crab' && proj.kind === 'sea_wave' && proj.deflected) {
          enemy.state = 'staggered';
          enemy.stateTimer = 1.65;
          enemy.vx = 0;
          audio.captainStagger = true;
        }
        damageEnemy(
          state,
          enemy,
          proj.damage,
          dir,
          null,
          audio,
          proj.kind === 'shockwave' || proj.kind === 'cat_meteor',
          isHammerWave || (proj.stunDuration ?? 0) > 0,
          proj.kind === 'cat_meteor',
          proj.stunDuration ?? 1.25
        );
        proj.hitEnemyIds.push(enemy.id);

        if (proj.kind === 'acorn' && proj.bouncesLeft > 0) {
          let nextTarget: EnemyState | null = null;
          let bestDist = 130;
          for (const other of state.enemies) {
            if (!other.alive || proj.hitEnemyIds.includes(other.id)) continue;
            if (isBossKind(other.kind) && !state.bossTriggered) continue;
            const d = Math.hypot(
              other.x + other.w * 0.5 - proj.x,
              other.y + other.h * 0.5 - proj.y
            );
            if (d < bestDist) {
              bestDist = d;
              nextTarget = other;
            }
          }
          if (nextTarget) {
            proj.bouncesLeft -= 1;
            const dx = nextTarget.x + nextTarget.w * 0.5 - proj.x;
            const dy = nextTarget.y + nextTarget.h * 0.5 - proj.y;
            const dist = Math.hypot(dx, dy) || 1;
            proj.vx = (dx / dist) * 280;
            proj.vy = (dy / dist) * 280;
            continue;
          }
        }

        if (proj.pierceLeft > 0) {
          proj.pierceLeft -= 1;
        } else {
          proj.life = 0;
          break;
        }
      }
    }
  }

  // 3. Enemies & Enemy projectiles vs Player
  if (state.mode !== 'playing' || state.blessingChoices.length || state.dialogueQueue.length) return;
  const playerHurtbox: Rect = {
    x: player.x + 2,
    y: player.y + 2,
    w: player.w - 4,
    h: player.h - 3,
  };

  for (const enemy of state.enemies) {
    if (!enemy.alive || enemy.stunTimer > 0) continue;
    if (isBossKind(enemy.kind) && !state.bossTriggered) continue;
    if (((enemy.kind === 'boss_scarecrow' || enemy.kind === 'boss_mushroom' ||
          enemy.kind === 'boss_slime' || enemy.kind === 'boss_lava_lizard') && enemy.state === 'recover') ||
        ((enemy.kind === 'boss_crab' || enemy.kind === 'rock_golem' ||
          enemy.kind === 'boss_lava_lizard') && enemy.state === 'staggered')) continue;
    const enemyHitbox: Rect = {
      x: enemy.x + 2,
      y: enemy.y + 2,
      w: enemy.w - 4,
      h: enemy.h - 2,
    };
    if (rectsOverlap(playerHurtbox, enemyHitbox)) {
      const bossCharge = (enemy.kind === 'boss_scarecrow' || enemy.kind === 'boss_crab' ||
        enemy.kind === 'boss_lava_lizard') && enemy.state === 'charge';
      damagePlayer(state, enemy.contactDamage + (bossCharge ? 1 : 0), enemy.x + enemy.w * 0.5, audio, enemy);
      break;
    }
  }

  for (const proj of state.projectiles) {
    if (!proj.fromEnemy || proj.life <= 0) continue;
    const projRect: Rect = {
      x: proj.x - proj.radius + 1,
      y: proj.y - proj.radius + 1,
      w: Math.max(2, proj.radius * 2 - 2),
      h: Math.max(2, proj.radius * 2 - 2),
    };
    if (rectsOverlap(playerHurtbox, projRect)) {
      const raised = player.guardTimer > 0;
      if (damagePlayer(state, proj.damage, proj.x, audio, proj) ||
          (raised && player.guardTimer === 0 && audio.scarfParry)) {
        proj.life = 0;
      }
    }
  }
}
