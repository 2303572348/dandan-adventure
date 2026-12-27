import { hasBlessing } from './blessings';
import { damagePlayer, getPlayerAttackHitbox, registerComboHit } from './combat';
import { rectsOverlap } from './physics';
import { evaluateAchievements, getWeaponDisplayName, syncStateToSave } from './saveSystem';
import {
  GameAudioEvents,
  GameState,
  InputSnapshot,
  LevelProp,
  Rect,
  TILE_SIZE,
  WeaponKind,
  WeaponPedestal,
} from './types';

export function isStageClueLocked(state: GameState): boolean {
  const { level } = state;
  return !level.hasBoss && level.stageBossKind !== undefined &&
    state.enemies.some((enemy) => enemy.kind === level.stageBossKind && enemy.alive);
}

export function findNearbyMailbox(state: GameState): LevelProp | undefined {
  const { player, level } = state;
  return level.props.find((prop) =>
    prop.kind === 'mailbox' &&
    Math.hypot(player.x + player.w / 2 - prop.x - 8, player.y + player.h / 2 - prop.y + 18) < 27
  );
}

export function canRescueXiaoJing(state: GameState): boolean {
  const { player, xiaoJingPos } = state;
  return state.xiaoJingRescueReady && !state.xiaoJingFreed && xiaoJingPos !== null &&
    Math.hypot(player.x + player.w / 2 - xiaoJingPos.x - 10, player.y + player.h / 2 - xiaoJingPos.y - 10) < 42;
}

export function updateMovingPlatforms(state: GameState, dt: number): void {
  for (const mp of state.movingPlatforms) {
    mp.prevX = mp.x;
    mp.prevY = mp.y;
    mp.phase += dt * mp.speed;
    const t = 0.5 - 0.5 * Math.cos(mp.phase);
    mp.x = mp.startX + (mp.endX - mp.startX) * t;
    mp.y = mp.startY + (mp.endY - mp.startY) * t;
  }
}

export function updateUpdrafts(state: GameState, dt: number, descend = false): void {
  const { player, cat } = state;
  for (const z of state.updrafts) {
    if (!descend && rectsOverlap(player, z)) {
      player.vy = Math.max(-215, player.vy - z.strength * dt);
      player.onGround = false;
      player.canAirDash = true;
    }
    if (rectsOverlap(cat, z)) {
      cat.vy = Math.max(-195, cat.vy - z.strength * 0.9 * dt);
      cat.onGround = false;
    }
  }
}

export function updateSpikePipes(state: GameState, dt: number, audio: GameAudioEvents): void {
  const { player } = state;
  const cycleLen = 3.2; // 1.4s retracted, 0.55s warning glow, 1.25s spikes extended!
  state.spikePipeTime = (state.spikePipeTime + dt) % cycleLen;
  for (const sp of state.spikePipes) {
    const phase = (state.spikePipeTime + sp.cycleOffset) % cycleLen;
    sp.warning = phase >= 1.4 && phase < 1.95;
    sp.extended = phase >= 1.95;

    if (sp.extended) {
      const spikeRect: Rect = {
        x: sp.x + 3,
        y: sp.y - 8,
        w: sp.w - 6,
        h: 9,
      };
      if (rectsOverlap(player, spikeRect)) {
        damagePlayer(state, 1, sp.x + sp.w * 0.5, audio);
      }
    }
  }
}

export function tryEnterWarpPipe(
  state: GameState,
  input: InputSnapshot,
  audio: GameAudioEvents
): boolean {
  if (!input.downPressed) return false;
  const { player, cat } = state;
  if (!player.onGround) return false;

  for (const pipe of state.pipes) {
    const pCenter = player.x + player.w * 0.5;
    const onPipeTop =
      pCenter >= pipe.x - 2 &&
      pCenter <= pipe.x + pipe.w + 2 &&
      Math.abs(player.y + player.h - pipe.y) <= 6;
    if (!onPipeTop) continue;

    // Classic Mario pipe warp with visual shrink/pop-out animation!
    player.pipeWarpOrigin = { x: pipe.x + pipe.w * 0.5, y: pipe.y };
    player.pipeWarpTarget = { x: pipe.destX, y: pipe.destY };
    player.pipeWarpPhase = 'out';
    player.pipeWarpTimer = 0.36;

    player.x = pipe.destX;
    player.y = pipe.destY;
    player.vx = 0;
    player.vy = -125;
    player.lastSafeX = pipe.destX;
    player.lastSafeY = pipe.destY;

    cat.x = Math.max(4, pipe.destX - 18);
    cat.y = pipe.destY;
    cat.vx = 0;
    cat.vy = -90;
    cat.idleAction = 'none';

    state.warpFlashTimer = 0.35;
    audio.pipeWarp = true;
    state.floatingTexts.push({
      x: pipe.destX + 8,
      y: pipe.destY - 12,
      vy: -24,
      text: pipe.label ? `管道传送 → ${pipe.label}` : '✦ 管道传送! ✦',
      color: '#9cf587',
      size: 15,
      life: 1.0,
      maxLife: 1.0,
    });
    for (let i = 0; i < 12; i++) {
      state.particles.push({
        x: pipe.destX + 8,
        y: pipe.destY + 8,
        vx: (Math.random() - 0.5) * 90,
        vy: -30 - Math.random() * 65,
        size: 3,
        color: i % 2 === 0 ? '#9cf587' : '#fff8c4',
        life: 0.45,
        maxLife: 0.45,
        gravity: 120,
        glow: true,
      });
    }
    return true;
  }
  return false;
}

export function updateSwitches(state: GameState, audio: GameAudioEvents): void {
  const { player } = state;
  for (const sw of state.switches) {
    if (sw.pressed) continue;
    if (rectsOverlap(player, sw)) {
      sw.pressed = true;
      audio.switchClick = true;
      state.shakeTimer = Math.max(state.shakeTimer, 0.25);
      state.shakeIntensity = Math.max(state.shakeIntensity, 3.2);

      const previousTiles = state.tiles;
      for (const bt of sw.bridgeTiles) {
        const row = state.tiles[bt.ty];
        if (row && bt.tx >= 0 && bt.tx < row.length) {
          if (row[bt.tx] !== bt.tile) {
            if (state.tiles === previousTiles) state.tiles = [...previousTiles];
            if (row === previousTiles[bt.ty]) state.tiles[bt.ty] = [...row];
            state.tiles[bt.ty][bt.tx] = bt.tile;
          }
          for (let i = 0; i < 4; i++) {
            state.particles.push({
              x: bt.tx * TILE_SIZE + 8,
              y: bt.ty * TILE_SIZE + 4,
              vx: (Math.random() - 0.5) * 55,
              vy: -35 - Math.random() * 35,
              size: 3,
              color: '#ffe56b',
              life: 0.55,
              maxLife: 0.55,
              gravity: 140,
              glow: true,
            });
          }
        }
      }

      state.floatingTexts.push({
        x: sw.x + sw.w * 0.5,
        y: sw.y - 12,
        vy: -24,
        text: `✦ 机关启动：${sw.label}! ✦`,
        color: '#ffe56b',
        size: 16,
        life: 1.3,
        maxLife: 1.3,
      });
    }
  }
}

export function updateBreakables(state: GameState, audio: GameAudioEvents): void {
  const player = state.player;
  const attackBox = getPlayerAttackHitbox(player);

  for (const prop of state.breakables) {
    if (prop.broken) continue;

    let hit = false;
    if (attackBox && rectsOverlap(attackBox, prop)) {
      hit = true;
    } else {
      for (const proj of state.projectiles) {
        if (proj.fromEnemy || proj.life <= 0) continue;
        const pRect: Rect = {
          x: proj.x - proj.radius,
          y: proj.y - proj.radius,
          w: proj.radius * 2,
          h: proj.radius * 2,
        };
        if (rectsOverlap(pRect, prop)) {
          hit = true;
          if (proj.pierceLeft <= 0 && !proj.returning) proj.life = 0;
          break;
        }
      }
    }

    if (!hit) continue;

    prop.broken = true;
    audio.crateBreak = true;
    registerComboHit(state);
    state.shakeTimer = Math.max(state.shakeTimer, 0.08);
    state.shakeIntensity = Math.max(state.shakeIntensity, 2.0);

    const shardColor =
      prop.kind === 'crystal'
        ? '#8ef5ff'
        : prop.kind === 'pumpkin_box'
          ? '#ff9233'
          : '#c98842';
    for (let i = 0; i < 10; i++) {
      state.particles.push({
        x: prop.x + prop.w * 0.5,
        y: prop.y + prop.h * 0.5,
        vx: (Math.random() - 0.5) * 110,
        vy: -35 - Math.random() * 75,
        size: i % 2 === 0 ? 3 : 2,
        color: i % 3 === 0 ? '#fff5c4' : shardColor,
        life: 0.45,
        maxLife: 0.45,
        gravity: 240,
      });
    }

    if (prop.drop === 'coins') {
      const amt = hasBlessing(state, 'gold_magnet') ? 24 : 12;
      player.coins += amt;
      player.score += 80;
      state.floatingTexts.push({
        x: prop.x + 8,
        y: prop.y - 6,
        vy: -28,
        text: `+${amt} 金币`,
        color: '#ffe56b',
        size: 14,
        life: 0.8,
        maxLife: 0.8,
      });
      evaluateAchievements(state, audio);
    } else {
      state.mushrooms.push({
        id: state.nextEntityId++,
        kind: prop.drop,
        x: prop.x + 1,
        y: prop.y + 2,
        w: 14,
        h: 14,
        bobPhase: 0,
        collected: false,
      });
    }
  }
}

export function equipFromPedestal(
  state: GameState,
  ped: WeaponPedestal,
  audio: GameAudioEvents
): boolean {
  const { player } = state;
  const incoming: WeaponKind = ped.weapon;

  // Already equipped in one of our 2 slots? Just switch to it!
  if (player.weapons[0] === incoming || player.weapons[1] === incoming) {
    const slot = player.weapons[0] === incoming ? 0 : 1;
    if (player.activeSlot !== slot) {
      player.activeSlot = slot;
      syncStateToSave(state);
    }
    audio.switchWeapon = true;
    return true;
  }

  if (!player.unlockedWeapons.includes(incoming)) {
    player.unlockedWeapons.push(incoming);
  }
  const displayName = getWeaponDisplayName(incoming, player.weaponLevels[incoming] ?? 1);

  // Empty Slot 2 -> auto-equip into Slot 2 and immediately hold it!
  if (player.weapons[1] === null) {
    player.weapons[1] = incoming;
    player.activeSlot = 1;
    ped.pickedUp = true;
    audio.weaponPickup = true;
    state.floatingTexts.push({
      x: player.x + player.w * 0.5,
      y: player.y - 12,
      vy: -26,
      text: `✦ 装备副手: ${displayName} ([Q]切换)! ✦`,
      color: '#ffe86b',
      size: 16,
      life: 1.35,
      maxLife: 1.35,
    });
    // Trigger subtle Jett tip on first second weapon!
    if (state.levelIndex === 0 && !state.cat.speechText) {
      state.cat.speechText = '拿到新武器了！两把武器可以随时切换。';
      state.cat.speechTimer = 4.6;
    }
    evaluateAchievements(state, audio);
    return true;
  }

  // Both slots full -> swap active slot and leave old weapon right on the pedestal!
  const replaced = player.weapons[player.activeSlot]!;
  player.weapons[player.activeSlot] = incoming;
  ped.weapon = replaced;
  audio.weaponPickup = true;
  state.floatingTexts.push({
    x: player.x + player.w * 0.5,
    y: player.y - 12,
    vy: -26,
    text: `✦ 换装: ${displayName} (原武器留在石座) ✦`,
    color: '#ffe86b',
    size: 15,
    life: 1.25,
    maxLife: 1.25,
  });
  evaluateAchievements(state, audio);
  return true;
}

export function updateWeaponPedestals(
  state: GameState,
  dt: number,
  audio: GameAudioEvents
): void {
  const { player } = state;
  for (const ped of state.weaponPedestals) {
    if (ped.pickedUp) continue;
    ped.bobPhase += dt * 4;
    // Auto-equip seamlessly if Slot 2 is empty and player walks right over it!
    if (player.weapons[1] === null && rectsOverlap(player, ped)) {
      equipFromPedestal(state, ped, audio);
    }
  }
}
