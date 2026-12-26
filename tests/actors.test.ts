import { describe, expect, it } from 'vitest';
import { catPose, playerPose } from '../src/art/actors';
import { createGameState } from '../src/game/gameEngine';
import { createEnemy } from '../src/game/enemies';
import { creaturePose } from '../src/art/creatures';

describe('人物动作和招式', () => {
  it('稻草人和船长只在真正卸甲时露出破绽', () => {
    const straw = createEnemy(1, { kind: 'boss_scarecrow', tileX: 0, tileY: 0 });
    const crab = createEnemy(2, { kind: 'boss_crab', tileX: 0, tileY: 0 });
    for (const phase of ['patrol','telegraph','charge','recover','staggered'] as const) {
      straw.state = crab.state = phase;
      expect(creaturePose(straw) === 3).toBe(phase === 'recover');
      expect(creaturePose(crab) === 7).toBe(phase === 'staggered');
    }
  });
  it('三形态都有独立的待机、蓄力与冲击图帧', () => {
    const king = createEnemy(1, { kind: 'boss_slime', tileX: 0, tileY: 0 });
    const seen = new Set<number>();
    for (const phase of [1,2,3] as const) {
      king.phase = phase;
      for (const state of ['patrol','telegraph','jump'] as const) {
        king.state = state;
        seen.add(creaturePose(king));
      }
    }
    expect(seen.size).toBe(9);
  });
  it('着地、反击、吃蘑菇和空中下劈的姿势互相独立', () => {
    const { player: p } = createGameState(0, 'playing', undefined, false);
    p.onGround = true;
    expect(playerPose(p, true, false).slice(0, 2)).toEqual(['moves', 7]);
    p.attackTimer = .14;
    expect(playerPose(p, true, false).slice(0, 2)).toEqual(['moves', 1]);
    p.onGround = false;
    p.isDownSlash = true;
    expect(playerPose(p, false, false)).toEqual(['moves', 5, Math.PI / 2]);
    p.attackTimer = 0;
    p.eatTimer = .1;
    expect(playerPose(p, false, false).slice(0, 2)).toEqual(['moves', 9]);
  });
  it('Jett 接力时向上伸爪，扑击和窝在怀中各有相应姿势', () => {
    const { cat } = createGameState();
    cat.idleAction = 'groom';
    expect(catPose(cat)).toBe(3);
    cat.teamMove = { kind: 'lift', time: .15, origin: { x: 5, y: 10 }, target: { x: 20, y: 0 } };
    expect(catPose(cat)).toBe(5);
    cat.teamMove.kind = 'strike';
    expect(catPose(cat)).toBe(7);
    cat.hugTimer = .8;
    expect(catPose(cat)).toBe(2);
  });
});
