import { describe, expect, it } from 'vitest';
import { damageEnemy, damagePlayer, resolveCombat } from '../src/game/combat';
import { createEnemy } from '../src/game/enemies';
import { extractProgress, startBossPractice, startNewGame, stepGame } from '../src/game/gameEngine';
import { GUARD_COOLDOWN, GUARD_TIME, raiseScarf, wardFloor } from '../src/game/guardians';
import { guardianCue } from '../src/game/guardianCue';
import { type GameAudioEvents, type GameState, type InputSnapshot, type Projectile, TILE_SIZE } from '../src/game/types';
import { campaign, idle } from './support/campaign';

function duel(index = 0) {
  const s = startBossPractice(index, extractProgress(startNewGame(0, false)));
  s.bossIntroTimer = 0;
  s.cat.assistCooldown = 30;
  s.player.y = 16 * TILE_SIZE - s.player.h;
  s.player.onGround = true;
  return s;
}

function tick(s: GameState, input: Partial<InputSnapshot> = {}, n = 1) {
  const audio: GameAudioEvents = {};
  for (let i = 0; i < n; i++) Object.assign(audio, stepGame(s, { ...idle, ...input }, 1 / 60));
  return audio;
}

function shot(s: GameState, props: Partial<Projectile> = {}): Projectile {
  return {
    id: s.nextEntityId++, kind: 'boss_star', sourceId: s.enemies[0].id, fromEnemy: true,
    x: s.player.x + 7, y: s.player.y + 8, vx: 0, vy: 0, radius: 6, damage: 2,
    life: 1, maxLife: 1, color: '#ffd859', deflected: false, pierceLeft: 0, bouncesLeft: 0,
    hitEnemyIds: [], ...props,
  };
}

describe('围巾格挡与星盾', () => {
  it('只有战斗中才能格挡，窗口恰好 14 帧，落空后第 52 帧才能再举起', () => {
    expect(raiseScarf(startNewGame(0, false))).toBe(false);
    const s = duel();
    tick(s, { interactPressed: true });
    expect(s.player.guardTimer).toBe(GUARD_TIME);
    expect(s.player.guardCooldown).toBe(GUARD_COOLDOWN);
    tick(s, {}, 13);
    expect(s.player.guardTimer).toBeGreaterThan(0);
    tick(s);
    expect(s.player.guardTimer).toBe(0);
    tick(s, { interactPressed: true }, 37);
    expect(s.player.guardTimer).toBe(0);
    tick(s, { interactPressed: true });
    expect(s.player.guardTimer).toBe(GUARD_TIME);
  });

  it('提前太久会挨打，攻击和格挡同帧则优先接招', () => {
    const early = duel();
    tick(early, { interactPressed: true });
    tick(early, {}, 13);
    early.projectiles.push(shot(early));
    expect(tick(early).playerHurt).toBe(true);
    expect(early.player.hp).toBe(8);
    const s = duel(5);
    const bullet = shot(s);
    s.projectiles.push(bullet);
    const events = tick(s, { interactPressed: true, attackPressed: true, attackHeld: true });
    expect(events.scarfParry).toBe(true);
    expect(events.wardBreak).toBe(true);
    expect(events.slash).toBeUndefined();
    expect(bullet.life).toBe(0);
    expect(s.player.hp).toBe(10);
    expect(s.player.bondEnergy).toBe(68);
    expect(s.player.counterTargetId).toBe(s.enemies[0].id);
    expect(s.bossRushTookDamage).toBe(false);
    expect(s.enemies[0].ward).toBe(0);
  });

  it('命中停顿记住格挡，暂停会清空没执行的操作', () => {
    const s = duel();
    s.hitStopTimer = .025;
    tick(s, { interactPressed: true });
    expect(s.player.guardTimer).toBe(0);
    tick(s, {}, 2);
    expect(s.player.guardTimer).toBe(GUARD_TIME);
    const t = duel();
    t.hitStopTimer = .025;
    tick(t, { interactPressed: true });
    tick(t, { pausePressed: true });
    tick(t, { pausePressed: true });
    tick(t, {}, 3);
    expect(t.player.guardTimer).toBe(0);
  });

  it('不用举围巾也能过关，普通攻击停在保护线，女王每次施法碎一颗星', () => {
    const s = duel(2);
    const boss = s.enemies[0];
    expect(boss.ward).toBe(2);
    damageEnemy(s, boss, 999, 1, null, {});
    expect(boss.hp).toBe(wardFloor(boss));
    expect(damageEnemy(s, boss, 99, 1, null, {})).toBe(false);
    expect(s.player.comboCount).toBe(1);
    s.player.invulnTimer = 30;
    const releases: number[] = [];
    for (let i = 0; i < 900 && boss.ward; i++) {
      if (tick(s).wardBreak) releases.push(boss.ward);
    }
    expect(releases).toEqual([1, 0]);
    expect(s.projectiles.every(q => q.sourceId === boss.id)).toBe(true);
    damageEnemy(s, boss, 999, 1, null, {});
    expect(boss.alive).toBe(false);
    expect(s.projectiles.some(q => q.fromEnemy)).toBe(false);
  });

  it('擦到巡逻中的首领或挡住小怪的孢子无法破首领星盾', () => {
    const s = duel(5);
    const boss = s.enemies[0];
    expect(raiseScarf(s)).toBe(true);
    expect(damagePlayer(s, 3, 20, {}, boss)).toBe(false);
    expect(boss.ward).toBe(2);
    const t = duel(5);
    const other = createEnemy(t.nextEntityId++, { kind: 'shroomling', tileX: 8, tileY: 15 });
    t.enemies.push(other);
    t.projectiles.push(shot(t, { kind: 'spore', sourceId: other.id }));
    expect(tick(t, { interactPressed: true }).scarfParry).toBe(true);
    expect(t.enemies[0].ward).toBe(2);
    expect(t.player.counterTargetId).toBe(other.id);
  });

  it('一群弹幕只能奖励一次，完美闪避仅碎一颗星', () => {
    const s = duel(5);
    s.projectiles.push(shot(s), shot(s), shot(s));
    const events = tick(s, { dashPressed: true });
    expect(events.perfectDodge).toBe(true);
    expect(s.enemies[0].ward).toBe(1);
    expect(s.player.bondEnergy).toBe(65);
    expect(s.player.hp).toBe(10);
    expect(s.player.guardedCounter).toBe(false);
  });

  it('格挡镰刀冲锋会中断它，随后按一次攻击就能让 Jett 反击', () => {
    const s = duel();
    const b = s.enemies[0];
    Object.assign(b, { state: 'charge', stateTimer: .5, x: s.player.x + 7, vx: -200 });
    expect(tick(s, { interactPressed: true }).scarfParry).toBe(true);
    expect([b.state, b.vx]).toEqual(['recover', 0]);
    tick(s, { attackPressed: true });
    expect(tick(s, {}, 34).teamStrike).toBe(true);
    expect(b.hp).toBeLessThan(b.maxHp);
    expect(s.player.counterTimer).toBe(0);
    expect(s.player.guardedCounter).toBe(false);
  });

  it('挡下蟹船长的浪会掀开钳盾', () => {
    const s = duel(1);
    s.projectiles.push(shot(s, { kind: 'sea_wave' }));
    const audio = tick(s, { interactPressed: true });
    expect(audio.captainStagger).toBe(true);
    expect(s.enemies[0].state).toBe('staggered');
    expect(s.enemies[0].ward).toBe(0);
  });

  it('傀儡着地那一帧可以格挡冲击，格挡不会把它冻在半空', () => {
    const s = duel(3);
    const b = s.enemies[0];
    const x = s.player.x + 7;
    Object.assign(b, { x: x - b.w/2, y: 255 - b.h, vy: 152, vx: 0, state: 'jump', onGround: false,
      golemAttack: { kind: 'slam', impact: { x, y: 256 }, drops: [], onSeam: false } });
    const audio = tick(s, { interactPressed: true });
    expect(audio.bossSlam).toBe(true);
    expect(audio.scarfParry).toBe(true);
    expect(b.onGround).toBe(true);
    expect(s.player.hp).toBe(10);
  });

  it('火雨尚未落地时优先警告落点，按下劈能穿过热风口的木台', () => {
    const s = duel(4);
    const b = s.enemies[0];
    b.state = 'recover';
    b.stateTimer = 1.3;
    s.projectiles.push(shot(s, { kind: 'magma_ball', x: 400, y: 180 }));
    expect(guardianCue(s, b, false).name).toBe('火雨');
    s.projectiles = [];
    expect(guardianCue(s, b, true).name).toBe('背甲打开');
    Object.assign(s.player, { x: 11 * 16 + 3, y: 12 * 16 - s.player.h, onGround: true });
    tick(s, { downHeld: true, downPressed: true, attackPressed: true });
    expect(s.player.isDownSlash).toBe(true);
    tick(s, { downHeld: true }, 24);
    expect(s.player.y + s.player.h).toBe(256);
    expect(s.player.isDownSlash).toBe(false);
  });

  it('同帧击败对手时旧弹幕消失，不能输掉已获胜的战斗', () => {
    const s = duel(0);
    const b = s.enemies[0];
    b.state = 'recover';
    s.player.hp = 1;
    s.projectiles.push(shot(s, { kind: 'enemy_pumpkin' }));
    damageEnemy(s, b, 99, 1, null, {});
    resolveCombat(s, {});
    expect(s.player.hp).toBe(1);
    expect(s.projectiles).toHaveLength(0);
    tick(s, {}, 15);
    expect(s.mode).toBe('victory');
  });

  it.each([1, 7, 23])('用初始木剑和普通按键完成六王连战，随机种子 %i', seed => {
    const result = campaign(seed, true);
    expect(result.stages).toEqual([0, 1, 2, 3, 4, 5]);
    expect(result.phases).toEqual([1, 2, 3]);
    expect(result.save.stats.bossRushBestTime).toBeGreaterThan(0);
    expect(result.save.stats.bossesDefeated).toBeGreaterThanOrEqual(6);
    expect(result.save.xiaoJingRescued).toBe(false);
    expect(result.save.clues).toEqual([]);
    expect(result.parries).toBeGreaterThanOrEqual(1);
    expect(result.counters).toBeGreaterThanOrEqual(1);
  });
});
