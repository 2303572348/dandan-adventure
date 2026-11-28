import { hasBlessing, openBlessingDraft } from './blessings';
import { getPlayerAttackHitbox } from './combat';
import { moveAndCollide, rectsOverlap } from './physics';
import { WEAPON_CATALOG } from './story';
import {
  BUFF_DURATION,
  ChestItem,
  GameAudioEvents,
  GameState,
  MAX_MUSHROOM_POUCH,
  MushroomKind,
} from './types';

export const RED_MUSHROOM_HEAL = 3;

export const MUSHROOM_INFO: Record<
  MushroomKind,
  { name: string; effectDesc: string }
> = {
  red: { name: '红斑生命菇', effectDesc: '回复 3 点体力（满血可存背篓 [E]）' },
  glow: { name: '蓝萤疾风菇', effectDesc: '移动速度提升 45%，持续 10 秒' },
  golden: { name: '金光狂攻菇', effectDesc: '攻击速度翻倍，持续 10 秒' },
};

function spawnBuffParticles(state: GameState, primary: string, secondary: string): void {
  const player = state.player;
  const cx = player.x + player.w * 0.5;
  const cy = player.y + player.h * 0.4;
  for (let i = 0; i < 14; i++) {
    const angle = -Math.PI * 0.9 + Math.random() * Math.PI * 0.8;
    const speed = 28 + Math.random() * 62;
    state.particles.push({
      x: cx + (Math.random() - 0.5) * 10,
      y: cy + (Math.random() - 0.5) * 8,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 18,
      size: i % 2 === 0 ? 3 : 2,
      color: i % 3 === 0 ? '#fffbe0' : i % 2 === 0 ? primary : secondary,
      life: 0.45 + Math.random() * 0.35,
      maxLife: 0.8,
      gravity: -22,
      glow: true,
    });
  }
}

export function consumeRedMushroomNow(
  state: GameState,
  audio: GameAudioEvents
): number {
  const player = state.player;
  const before = player.hp;
  player.hp = Math.min(player.maxHp, player.hp + RED_MUSHROOM_HEAL);
  const actualHeal = player.hp - before;

  player.eatTimer = 0.58;
  state.cat.mood = 'love';
  state.cat.moodTimer = 1.2;
  audio.eatMushroom = true;

  state.floatingTexts.push({
    x: player.x + player.w * 0.5,
    y: player.y - 6,
    vy: -30,
    text: `+${actualHeal > 0 ? actualHeal : RED_MUSHROOM_HEAL} HP`,
    color: '#8cf57a',
    size: 16,
    life: 0.85,
    maxLife: 0.85,
  });
  spawnBuffParticles(state, '#89ec78', '#ffd4d4');
  return actualHeal;
}

export function applyMushroomBuff(
  state: GameState,
  kind: 'glow' | 'golden',
  audio: GameAudioEvents
): void {
  const player = state.player;
  player.eatTimer = 0.48;
  audio.buffPickup = true;
  const dur = hasBlessing(state, 'mushroom_feast') ? 16 : BUFF_DURATION;

  if (kind === 'glow') {
    player.speedBuffTimer = dur;
    state.floatingTexts.push({
      x: player.x + player.w * 0.5,
      y: player.y - 8,
      vy: -30,
      text: `✦ 疾风移速 +45% (${dur}s)`,
      color: '#7ef2ff',
      size: 15,
      life: 1.0,
      maxLife: 1.0,
    });
    spawnBuffParticles(state, '#7ceeff', '#a48bff');
  } else {
    player.attackSpeedBuffTimer = dur;
    state.floatingTexts.push({
      x: player.x + player.w * 0.5,
      y: player.y - 8,
      vy: -30,
      text: `✦ 狂攻射速 x2 (${dur}s)`,
      color: '#ffe46b',
      size: 15,
      life: 1.0,
      maxLife: 1.0,
    });
    spawnBuffParticles(state, '#ffd852', '#ff9e4a');
  }
}

export function tryEatFromPouch(state: GameState, audio: GameAudioEvents): boolean {
  const player = state.player;
  if (player.pouch.length === 0) return false;
  if (player.hp >= player.maxHp) {
    state.floatingTexts.push({
      x: player.x + player.w * 0.5,
      y: player.y - 6,
      vy: -22,
      text: '体力已满',
      color: '#f8e7b7',
      size: 14,
      life: 0.6,
      maxLife: 0.6,
    });
    return false;
  }

  player.pouch.shift();
  consumeRedMushroomNow(state, audio);
  return true;
}

export function updateMushrooms(
  state: GameState,
  dt: number,
  audio: GameAudioEvents
): void {
  const player = state.player;

  for (const item of state.mushrooms) {
    if (item.collected) continue;
    item.bobPhase += dt * 3.6;

    if (!rectsOverlap(player, item)) continue;

    if (item.kind === 'red') {
      if (player.hp < player.maxHp) {
        item.collected = true;
        player.score += 30;
        consumeRedMushroomNow(state, audio);
      } else if (item.encounterBossId === undefined && player.pouch.length < MAX_MUSHROOM_POUCH) {
        item.collected = true;
        player.pouch.push('red');
        player.score += 20;
        audio.pickupMushroom = true;
        state.floatingTexts.push({
          x: item.x + item.w * 0.5,
          y: item.y - 4,
          vy: -26,
          text: '红斑生命菇 收入背篓',
          color: '#ffe89c',
          size: 14,
          life: 0.78,
          maxLife: 0.78,
        });
      }
    } else if (item.kind === 'glow') {
      item.collected = true;
      player.score += 45;
      applyMushroomBuff(state, 'glow', audio);
    } else {
      item.collected = true;
      player.score += 55;
      applyMushroomBuff(state, 'golden', audio);
    }
  }
}

export function openTreasureChest(
  state: GameState,
  chest: ChestItem,
  audio: GameAudioEvents
): void {
  if (chest.opened) return;
  chest.opened = true;
  chest.openAnim = 0.01;
  audio.chestOpen = true;
  state.shakeTimer = Math.max(state.shakeTimer, 0.14);
  state.shakeIntensity = Math.max(state.shakeIntensity, 2.2);

  for (let i = 0; i < 16; i++) {
    const a = -Math.PI * 0.95 + Math.random() * Math.PI * 0.9;
    const spd = 45 + Math.random() * 75;
    state.particles.push({
      x: chest.x + chest.w * 0.5,
      y: chest.y + 4,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 30,
      size: i % 2 === 0 ? 3 : 2,
      color: i % 2 === 0 ? '#ffe56b' : '#fff8d6',
      life: 0.55 + Math.random() * 0.3,
      maxLife: 0.85,
      gravity: 190,
      glow: true,
    });
  }

  if (chest.reward === 'weapon' && chest.weaponReward) {
    state.weaponPedestals.push({
      id: state.nextEntityId++,
      weapon: chest.weaponReward,
      x: chest.x,
      y: chest.y - 2,
      w: 16,
      h: 16,
      bobPhase: 0,
      pickedUp: false,
    });
    state.floatingTexts.push({
      x: chest.x + chest.w * 0.5,
      y: chest.y - 14,
      vy: -24,
      text: `✦ 宝箱开启：${WEAPON_CATALOG[chest.weaponReward].name}! ✦`,
      color: '#ffe86b',
      size: 16,
      life: 1.2,
      maxLife: 1.2,
    });
    return;
  }

  if (chest.reward === 'totem' && !state.player.hasTotem) {
    state.totems.push({
      id: state.nextEntityId++,
      x: chest.x + 1,
      y: chest.y - 10,
      w: 14,
      h: 16,
      vx: 0,
      vy: -175,
      bobPhase: 0,
      collected: false,
      pickupDelay: 0.35,
    });
    state.floatingTexts.push({
      x: chest.x + chest.w * 0.5,
      y: chest.y - 12,
      vy: -24,
      text: '✦ 宝箱开启：黄金不死图腾! ✦',
      color: '#ffe86b',
      size: 16,
      life: 1.1,
      maxLife: 1.1,
    });
    if (!state.isHomestead && !state.isBossRush) {
      openBlessingDraft(state);
    }
  } else {
    state.mushrooms.push(
      {
        id: state.nextEntityId++,
        kind: 'red',
        x: chest.x - 10,
        y: chest.y - 2,
        w: 14,
        h: 14,
        bobPhase: 0,
        collected: false,
      },
      {
        id: state.nextEntityId++,
        kind: 'golden',
        x: chest.x + 14,
        y: chest.y - 2,
        w: 14,
        h: 14,
        bobPhase: 1.2,
        collected: false,
      }
    );
    const coinBonus = hasBlessing(state, 'gold_magnet') ? 40 : 20;
    state.player.coins += coinBonus;
    state.floatingTexts.push({
      x: chest.x + chest.w * 0.5,
      y: chest.y - 12,
      vy: -24,
      text: `✦ 宝箱开启：蘑菇礼盒 +${coinBonus}金币! ✦`,
      color: '#ffe86b',
      size: 16,
      life: 1.0,
      maxLife: 1.0,
    });
    if (!state.isHomestead) {
      openBlessingDraft(state);
    }
  }
}

export function updateChestsAndTotems(
  state: GameState,
  dt: number,
  audio: GameAudioEvents
): void {
  const player = state.player;
  const attackBox = getPlayerAttackHitbox(player);

  for (const chest of state.chests) {
    if (chest.opened) {
      chest.openAnim = Math.min(1, chest.openAnim + dt * 5);
      continue;
    }
    const touchedByPlayer = rectsOverlap(player, chest);
    const hitBySword = attackBox !== null && rectsOverlap(attackBox, chest);
    if (touchedByPlayer || hitBySword) {
      openTreasureChest(state, chest, audio);
    }
  }

  for (const totem of state.totems) {
    if (totem.collected) continue;
    totem.bobPhase += dt * 4.2;
    if (totem.pickupDelay > 0) {
      totem.pickupDelay = Math.max(0, totem.pickupDelay - dt);
    }
    const body = {
      x: totem.x,
      y: totem.y,
      w: totem.w,
      h: totem.h,
      vx: totem.vx,
      vy: totem.vy,
      onGround: false,
    };
    moveAndCollide(body, state.tiles, dt, true, 0, Number.POSITIVE_INFINITY, state.movingPlatforms);
    totem.x = body.x;
    totem.y = body.y;
    totem.vx = body.vx;
    totem.vy = body.vy;

    if (totem.pickupDelay <= 0 && rectsOverlap(player, totem)) {
      if (!player.hasTotem) {
        totem.collected = true;
        player.hasTotem = true;
        player.score += 150;
        audio.totemPickup = true;
        state.floatingTexts.push({
          x: player.x + player.w * 0.5,
          y: player.y - 10,
          vy: -26,
          text: '获得 黄金不死图腾!',
          color: '#ffe86b',
          size: 16,
          life: 1.15,
          maxLife: 1.15,
        });
        spawnBuffParticles(state, '#ffe866', '#72f283');
      }
    }
  }
}
