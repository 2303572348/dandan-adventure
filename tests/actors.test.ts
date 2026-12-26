import { describe, expect, it } from 'vitest';
import { catPose, playerPose } from '../src/art/actors';
import { createGameState } from '../src/game/gameEngine';

describe('人物动作和招式', () => {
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
