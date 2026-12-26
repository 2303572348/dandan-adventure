import { describe, expect, it } from 'vitest';
import { campaign } from './support/campaign';
import { ALL_CLUE_IDS } from '../src/game/story';

describe('从空白存档出发，只用正常操作完成营救', () => {
  it.each([1, 9, 318])('随机路线 %i 穿过六地，取得六件信物，战胜三形态并回到农舍', seed => {
    const run = campaign(seed);
    expect(run.chapters).toEqual(['farm', 'dock', 'forest', 'mine', 'volcano']);
    expect(run.phases).toEqual([1, 2, 3]);
    expect(run.save.clues).toEqual(ALL_CLUE_IDS);
    expect(run.save.xiaoJingRescued).toBe(true);
    expect(run.save.campfireCheckpoint).toBeUndefined();
    expect(run.save.stats.bossesDefeated).toBe(6);
    expect(run.tape.some(c => c.scene === 'ruins-reunion')).toBe(true);
  });
});
