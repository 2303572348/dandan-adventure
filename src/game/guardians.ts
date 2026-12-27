import type { EnemyState, GameAudioEvents, GameState } from './types';
import { COUNTER_WINDOW } from './types';

export const GUARD_TIME = 14 / 60;
export const GUARD_COOLDOWN = 52 / 60;

/** Separate body contact from a committed attack, including the impact on
 * the exact frame a jumping guardian transitions back to recovery. */
export type HitSource = EnemyState | { sourceId?: number };

export function attackingGuardian(s: GameState, hit: HitSource) {
  if (!s.bossTriggered) return;
  if ('state' in hit && hit.state !== 'jump' && hit.state !== 'charge') return;
  const id = 'state' in hit ? hit.id : hit.sourceId;
  if (id == null) return;
  return s.enemies.find(e => e.id === id && e.alive && e.kind === s.level.stageBossKind);
}

/** Each star keeps one third of the health bar intact. Stars fracture on
 * committed boss attacks, so evasion alone is always a valid strategy. */
export function wardFloor(boss: EnemyState) {
  return Math.ceil(boss.maxHp * (boss.ward ?? 0) / 3);
}

export function crackWard(s: GameState, boss: EnemyState, audio: GameAudioEvents, all = false) {
  if (!boss.ward || !boss.alive) return;
  boss.ward = all ? 0 : boss.ward - 1;
  const x = boss.x + boss.w / 2, y = boss.y + 4;
  audio.wardBreak = true;
  for (let i = 0; i < 16; i++) {
    const a = Math.PI * i / 8;
    s.particles.push({
      x, y, vx: Math.cos(a) * 104, vy: Math.sin(a) * 68 - 30, gravity: 89, size: i % 2 + 2,
      life: .46, maxLife: .46, glow: true, color: i % 2 ? '#89f2ff' : '#fff5c6',
    });
  }
  if (!all) s.floatingTexts.push({
    x, y: y - 10, vy: -24, text: boss.ward ? '星盾裂开' : '星盾解除', size: 18,
    color: '#9bfff0', life: .85, maxLife: .85,
  });
}

export function raiseScarf(s: GameState) {
  const p = s.player;
  if (!s.bossTriggered || p.guardCooldown > 0 || p.hurtTimer > .1 || p.dashTimer > 0 ||
      p.ultimateActiveTimer > 0 || p.pipeWarpTimer > 0 || p.hugTimer > 0) return false;
  // Cancel the swing, not the existing weapon cooldown. A held attack must
  // not parry a projectile automatically just before it reaches the scarf.
  p.attackTimer = 0;
  p.bufferedAttack = null;
  p.isDownSlash = false;
  p.guardTimer = GUARD_TIME;
  p.guardCooldown = GUARD_COOLDOWN;
  return true;
}

export function catchWithScarf(s: GameState, attacker: HitSource, audio: GameAudioEvents) {
  const p = s.player;
  if (!s.bossTriggered || s.mode !== 'playing' || p.guardTimer <= 0 || p.invulnTimer > 0 ||
      p.dashTimer > 0 || p.ultimateActiveTimer > 0) return false;
  p.guardTimer = 0;
  p.guardCooldown = .38;
  p.invulnTimer = .56;
  p.attackCooldown = 0;
  p.dashCooldown = 0;
  p.canAirDash = true;
  p.counterTimer = COUNTER_WINDOW;
  p.guardedCounter = true;
  const boss = attackingGuardian(s, attacker);
  p.counterTargetId = 'state' in attacker ? attacker.id : attacker.sourceId ?? null;
  if (boss) {
    crackWard(s, boss, audio, true);
    // Do not suspend a leaping enemy in mid-air. Grounded rushes can be
    // turned into a punish window on contact, including armoured charges.
    if (boss.state === 'charge' && attacker === boss) {
      boss.state = boss.kind === 'boss_crab' || boss.kind === 'boss_lava_lizard' ? 'staggered' : 'recover';
      boss.stateTimer = 1.5;
      boss.vx = 0;
    }
    if (boss.kind === 'boss_crab' && !('state' in attacker) && boss.state !== 'jump') {
      boss.state = 'staggered';
      boss.stateTimer = 1.65;
      boss.vx = 0;
      audio.captainStagger = true;
    }
  }
  s.hitStopTimer = Math.max(s.hitStopTimer, .085);
  s.shakeTimer = Math.max(s.shakeTimer, .13);
  s.shakeIntensity = 2.6;
  audio.scarfParry = true;
  const x = p.x + p.w / 2, y = p.y + p.h / 2;
  for (let i = 0; i < 20; i++) {
    const a = Math.PI * i / 10;
    s.particles.push({
      x, y, vx: Math.cos(a) * 111, vy: Math.sin(a) * 115, gravity: 24, size: 1 + i % 3,
      life: .32, maxLife: .32, glow: true, color: i % 2 ? '#ff9957' : '#fff3a9',
    });
  }
  return true;
}
