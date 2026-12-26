import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTitleState, extractProgress, pauseOnFocusLoss, startTimeTrial, stepGame } from '../src/game/gameEngine';
import { createDefaultSaveData, persistSaveData } from '../src/game/saveSystem';
import { TRIALS, gatePosition } from '../src/game/trialCourses';
import { formatTime, readTrialRecord, sampleGhost, submitTrial, trialKey, trialMedal, type TrialRecord } from '../src/game/trialRecords';
import { raceIdle, raceInput, trialTapes } from './support/race';
import type { GameState, InputSnapshot } from '../src/game/types';

afterEach(() => { vi.unstubAllGlobals(); });
function race(course = 0) {
  const title = createTitleState(createDefaultSaveData());
  title.player.blessings = ['swift_breeze'];
  title.player.hasTotem = true;
  title.saveData.boughtBento = true;
  title.saveData.campfireCheckpoint = { levelIndex: 0, tileX: 80, tileY: 15 };
  const carry = extractProgress(title, false);
  return { s: startTimeTrial(course, carry), carry };
}
function tick(s: GameState, options: Partial<InputSnapshot> = {}) {
  return stepGame(s, { ...raceIdle, ...options }, 1/60);
}
function slot() {
  const contents = new Map<string, string>();
  const storage = { getItem: (key: string) => contents.get(key) ?? null,
    setItem: vi.fn((key: string, data: string) => { contents.set(key, data); }) };
  vi.stubGlobal('localStorage', storage);
  vi.stubGlobal('window', { localStorage: storage });
  return storage;
}

describe('风铃竞速', () => {
  it.each(TRIALS.map((route, i) => [i, route.title] as const))('%i %s，按键全程金牌、保存影子并保留原篝火', (course) => {
    const storage = slot();
    const { s, carry } = race(course);
    const before = structuredClone(carry);
    expect(s.player.blessings).toEqual([]);
    expect(s.player.hasTotem).toBe(false);
    expect(s.player.speedBuffTimer).toBe(0);
    persistSaveData(s.saveData);
    let chimes = 0;
    for (const cell of trialTapes[course]) {
      for (let j = 0; j < 8; j++) {
        const events = tick(s, raceInput(cell, j));
        if (events.windChime) {
          chimes++;
          expect(s.player.canJettJump && s.player.canAirDash && !s.player.dashCooldown).toBe(true);
        }
      }
    }
    expect(chimes).toBe(TRIALS[course].bells.length);
    expect(s.mode).toBe('trial_finish');
    expect(s.trial!.falls).toBe(0);
    expect(trialMedal(course, s.trial!.ticks)).toBe('金牌');
    expect(readTrialRecord(course)).toMatchObject({ ticks: s.trial!.ticks, splits: s.trial!.splits, ghost: s.trial!.ghost });
    expect(s.trial!.ghost.length).toBeGreaterThan(45);
    const frozen = s.trial!.ticks;
    tick(s, { jumpPressed: true, pausePressed: true });
    expect(s.trial!.ticks).toBe(frozen);
    expect(storage.setItem).toHaveBeenCalledTimes(1);
    expect(storage.setItem.mock.calls[0][0]).toBe(trialKey(course));
    expect(extractProgress(s)).toEqual(before);
    expect(carry).toEqual(before);
  });
  it('起跑前和失焦暂停时冻结平台、记录和时钟，重来清空单局状态', () => {
    const { s, carry } = race(1);
    const lift = s.movingPlatforms[0];
    for (let i = 0; i < 130; i++) tick(s, { attackPressed: true, interactPressed: true, journalPressed: true });
    expect(lift.phase).toBe(0);
    expect(s.trial!.ticks).toBe(0);
    expect(s.journalOpen).toBe(false);
    tick(s, { right: true });
    expect(s.trial!.ticks).toBe(1);
    const phase = lift.phase;
    pauseOnFocusLoss(s);
    for (let i = 0; i < 150; i++) tick(s);
    expect(lift.phase).toBe(phase);
    expect(s.trial!.ticks).toBe(1);
    tick(s, { pausePressed: true });
    tick(s, { restartPressed: true });
    expect(s.trial).toMatchObject({ ticks: 0, splits: [], falls: 0, returnProgress: carry });
    expect(s.movingPlatforms[0].phase).toBe(0);
  });
  it('漏过前一枚不能抄近道，落水回上一个安全落点并加两秒', () => {
    const { s } = race();
    const bells = TRIALS[0].bells;
    const second = gatePosition(bells[1]);
    Object.assign(s.player, { x: second.x-7, y: second.y-9 });
    tick(s, { right: true });
    expect(s.trial!.splits).toHaveLength(0);
    const first = gatePosition(bells[0]);
    Object.assign(s.player, { x: first.x-7, y: first.y-9 });
    tick(s);
    expect(s.trial!.splits).toEqual([2]);
    Object.assign(s.player, { x: 205, y: 259, vy: 300, onGround: false });
    tick(s);
    expect(s.player.x + 7).toBe(first.x);
    expect(s.player.y + s.player.h).toBe(bells[0][1] * 16);
    expect(s.player.hp).toBe(s.player.maxHp);
    expect(s.trial).toMatchObject({ ticks: 123, falls: 1, splits: [2] });
  });
});

describe('个人纪录', () => {
  const record: TrialRecord = { ticks: 600, splits: [30,100,200,300,400,500,550,600], ghost: [[0,55,224,1],[5,73,199,3]] };
  it('只保存更快的纪录，六条路线互不覆盖', () => {
    const storage = slot();
    expect(submitTrial(0, record).saved).toBe(true);
    expect(submitTrial(0, record).improved).toBe(false);
    expect(submitTrial(0, { ...record, ticks: 660, splits: [...record.splits.slice(0,-1),660] }).improved).toBe(false);
    expect(readTrialRecord(1)).toBeNull();
    expect(storage.setItem).toHaveBeenCalledTimes(1);
  });
  it('拒绝损坏的分段时间，影子损坏时单独保留成绩', () => {
    const storage = slot();
    for (const value of [null, {}, { ...record, splits: [1,2,3,4,5,4,7,600] }, { ...record, ticks: '600' }]) {
      storage.setItem(trialKey(0), JSON.stringify(value));
      expect(readTrialRecord(0)).toBeNull();
    }
    storage.setItem(trialKey(0), JSON.stringify({ ...record, ghost: [[1,4,6,98]] }));
    expect(readTrialRecord(0)).toEqual({ ...record, ghost: [] });
  });
  it('空间不足时只记成绩，存储被禁用时仍正常完赛', () => {
    const storage = slot();
    storage.setItem.mockImplementationOnce(() => { throw Error('quota'); });
    expect(submitTrial(0, record).saved).toBe(true);
    expect(readTrialRecord(0)?.ghost).toEqual([]);
    storage.setItem.mockImplementation(() => { throw Error('blocked'); });
    expect(submitTrial(1, record)).toMatchObject({ saved: false, improved: true });
  });
  it('对齐分秒和回放坐标，不在跌落后倒飞', () => {
    expect(formatTime(3599)).toBe('59.98');
    expect(formatTime(3600)).toBe('1:00.00');
    expect(sampleGhost(record.ghost, 2)).toEqual([2,62.2,214,1]);
    expect(sampleGhost([[2,70,220,2],[123,50,210,1]], 50)).toEqual([2,70,220,2]);
    expect(sampleGhost(record.ghost, 9)).toBeNull();
  });
});
