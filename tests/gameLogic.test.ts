import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { applyBlessingChoice } from '../src/game/blessings';
import { BOSS_RUSH_WAVES, spawnBossRushWave } from '../src/game/bossRush';
import { damageEnemy, damagePlayer, getActiveWeapon } from '../src/game/combat';
import { createEnemy } from '../src/game/enemies';
import { crackWard } from '../src/game/guardians';
import {
  createGameState,
  createTitleState,
  enterHomestead,
  extractProgress,
  startBossPractice,
  startBossRush,
  startNewGame,
  startSelectedTitleLevel,
  stepGame,
} from '../src/game/gameEngine';
import { handleHomesteadButton } from '../src/game/homestead';
import { ALL_LEVELS } from '../src/game/levels';
import { CHIME_ROUTES } from '../src/game/windChimes';
import { isOneWayTile, isSolidTile } from '../src/game/physics';
import { createDefaultSaveData, loadSaveData, persistSaveData } from '../src/game/saveSystem';
import { ALL_CLUE_IDS } from '../src/game/story';
import { EnemyState, GameAudioEvents, InputSnapshot, PLAYER_SPEED, Projectile, TILE_SIZE, TileType, WORLD_VIEW_H, WORLD_VIEW_W } from '../src/game/types';

function emptyInput(overrides: Partial<InputSnapshot> = {}): InputSnapshot {
  return {
    left: false,
    right: false,
    downHeld: false,
    downPressed: false,
    jumpHeld: false,
    jumpPressed: false,
    attackPressed: false,
    dashPressed: false,
    eatPressed: false,
    interactPressed: false,
    switchWeaponPressed: false,
    selectSlot: null,
    selectLevelIndex: null,
    journalPressed: false,
    ultimatePressed: false,
    homesteadPressed: false,
    restartPressed: false,
    pausePressed: false,
    confirmPressed: false,
    ...overrides,
  };
}

function stepFrames(
  state: ReturnType<typeof startNewGame>,
  frames: number,
  inputFactory: (i: number) => InputSnapshot = () => emptyInput()
) {
  let combined: GameAudioEvents = {};
  for (let i = 0; i < frames; i++) {
    const events = stepGame(state, inputFactory(i), 1 / 60);
    combined = { ...combined, ...events };
  }
  return combined;
}

function makeProjectile(overrides: Partial<Projectile> = {}): Projectile {
  return {
    id: 1000, kind: 'star', x: 0, y: 0, vx: 0, vy: 0, radius: 5,
    fromEnemy: false, damage: 1, life: 1, maxLife: 1, color: '#fff', deflected: false,
    pierceLeft: 0, bouncesLeft: 0, hitEnemyIds: [], ...overrides,
  };
}

describe('蛋蛋与 Jett 的配合', () => {
  it('站在蘑菇平台上向下即可去取信物，穿过一层后仍能着地', () => {
    const s = startNewGame(2, false);
    Object.assign(s.player, { x: 53 * TILE_SIZE, y: 9 * TILE_SIZE - s.player.h, onGround: true });
    stepFrames(s, 25, i => emptyInput({ downHeld: true, downPressed: i === 0 }));
    expect(s.player.onGround).toBe(true);
    expect(s.player.y + s.player.h).toBe(12 * TILE_SIZE);
    stepFrames(s, 25, i => emptyInput({ downHeld: true, jumpPressed: i === 0, jumpHeld: i === 0 }));
    expect(s.player.y + s.player.h).toBe(16 * TILE_SIZE);
    stepFrames(s, 5, i => emptyInput({ downHeld: true, downPressed: i === 0 }));
    expect(s.player.y + s.player.h).toBe(16 * TILE_SIZE);
  });

  it('跳起后抱着 Jett 仍会落地，反复互动不能悬停', () => {
    const s = startNewGame(0, false);
    stepFrames(s, 20, i => emptyInput({ jumpPressed: i === 0, jumpHeld: true }));
    expect(s.player.onGround).toBe(false);
    const events = stepFrames(s, 53, i => emptyInput({ interactPressed: i % 5 === 0 }));
    expect(events.catPurr).toBe(true);
    expect(s.player.onGround).toBe(true);
    expect(s.cat.y + s.cat.h).toBe(s.player.y + s.player.h);
  });

  it('登场介绍期间伤害和连战秒表暂停，主动冲刺则立即向前', () => {
    const s = startBossRush();
    const start = s.player.x;
    stepFrames(s, 46, () => emptyInput({ right: true }));
    expect(s.bossRushTimer).toBe(0);
    expect(s.player.x).toBe(start);
    expect(s.player.hp).toBe(s.player.maxHp);
    const events = stepGame(s, emptyInput({ right: true, dashPressed: true }), 1/60);
    expect(events.dash).toBe(true);
    expect(s.player.x).toBeGreaterThan(start);
    expect(s.bossIntroTimer).toBe(0);
  });
  it('乘热风入场时，镜头同时看得见蛋蛋、炎蜥和落脚点', () => {
    const s = startBossPractice(4, extractProgress(createTitleState(createDefaultSaveData())));
    const boss = s.enemies[0];
    s.player.y = 117;
    s.player.onGround = false;
    s.cameraY = 0;
    stepFrames(s, 91);
    expect(s.player.y - s.cameraY).toBeGreaterThan(40);
    expect(boss.y + boss.h - s.cameraY).toBeLessThan(WORLD_VIEW_H - 30);
  });
  it('农舍的信箱优先于拥抱，团聚后有小井的新便条', () => {
    const home = enterHomestead();
    stepGame(home, emptyInput({ interactPressed: true }), 1 / 60);
    expect(home.dialogueQueue[0].speaker).toBe('letter');
    expect(home.player.hugTimer).toBe(0);
    const after = enterHomestead();
    after.saveData.xiaoJingRescued = true;
    stepGame(after, emptyInput({ interactPressed: true }), 1 / 60);
    expect(after.dialogueQueue[0].text).toContain('另外六页');
  });

  it('暂回标题再出发，保留已经携带的祝福、图腾、红菇和分数', () => {
    const run = startNewGame(0, false);
    run.player.hasTotem = true;
    run.player.pouch.push('red');
    run.player.blessings.push('iron_shell');
    run.player.score = 790;
    const carry = extractProgress(run);
    const resumed = startSelectedTitleLevel(createTitleState(carry.saveData, carry));
    expect(resumed.player).toMatchObject({
      hasTotem: true, pouch: ['red'], blessings: ['iron_shell'], score: 790, maxHp: 12,
    });
  });

  it('亲密度已满和手上有图腾时不会重复扣金币，也不接受未知的农舍选项', () => {
    const home = enterHomestead();
    home.player.hasTotem = true;
    home.saveData.xiaoJingRescued = true;
    home.saveData.jettAffinityXp = 210;
    home.saveData.coins = home.player.coins = 200;
    const before = structuredClone(home.saveData);
    for (const id of ['feed_jett', 'buy_totem', 'bgm:unknown', 'ultimate:constructor', 'launch_stage:', 'launch_stage:0.1']) {
      expect(handleHomesteadButton(home, id, {})).toEqual({ type: 'handled' });
    }
    expect(home.saveData).toEqual(before);
    expect(home.player.coins).toBe(200);
  });

  it('空中接力一次，按住不会反复触发，落地重新获得', () => {
    const state = startNewGame(0, false);
    stepFrames(state, 22, i => emptyInput({ jumpPressed: i === 0, jumpHeld: i < 21 }));
    const y = state.player.y;
    const lift = stepGame(state, emptyInput({ jumpPressed: true, jumpHeld: true }), 1 / 60);
    expect(lift.jettJump).toBe(true);
    expect(state.cat.teamMove?.kind).toBe('lift');
    expect(state.player.canJettJump).toBe(false);
    const spam = stepFrames(state, 17, () => emptyInput({ jumpPressed: true, jumpHeld: true }));
    expect(spam.jettJump).toBeUndefined();
    expect(state.player.y).toBeLessThan(y - 30);
    stepFrames(state, 90);
    expect(state.player.onGround).toBe(true);
    expect(state.player.canJettJump).toBe(true);
    expect(state.cat.teamMove).toBeNull();
  });

  it('快落地时会记住下一跳，不误用接力', () => {
    const state = startNewGame(0, false);
    Object.assign(state.player, { y: 233, onGround: false, vy: 260 });
    const events = stepFrames(state, 5, i => emptyInput({ jumpPressed: i === 0, jumpHeld: true }));
    expect(events.jettJump).toBeUndefined();
    expect(events.jump).toBe(true);
    expect(state.player.canJettJump).toBe(true);
  });

  it('迎面闪避后，攻击指挥 Jett 回身打击原目标，只生效一次', () => {
    const state = startNewGame(0, false);
    state.cat.assistCooldown = 99;
    const e = state.enemies[0];
    Object.assign(e, { x: state.player.x + 15, y: 242, hp: 20, maxHp: 20, vx: 0 });
    const dodge = stepGame(state, emptyInput({ right: true, dashPressed: true }), 1 / 60);
    expect(dodge.perfectDodge).toBe(true);
    expect(state.player.hp).toBe(10);
    expect(state.player.counterTargetId).toBe(e.id);
    expect(state.player.bondEnergy).toBe(15);
    stepFrames(state, 16, () => emptyInput({ right: true }));
    stepGame(state, emptyInput({ attackPressed: true }), 1 / 60);
    expect(state.cat.teamMove).toMatchObject({ kind: 'strike', enemyId: e.id });
    expect(state.player.counterTimer).toBe(0);
    expect(stepFrames(state, 18).teamStrike).toBe(true);
    expect(e.hp).toBeLessThan(20);
    expect(stepFrames(state, 8).teamStrike).toBeUndefined();
  });

  it('躲过一排弹幕只奖励一次，反击过期后不触发', () => {
    const state = startNewGame(0, false);
    for (let i = 0; i < 3; i++) state.projectiles.push(makeProjectile({
      id: 800 + i, x: state.player.x + 14, y: state.player.y + 8, fromEnemy: true,
    }));
    expect(stepFrames(state, 1, () => emptyInput({ dashPressed: true })).perfectDodge).toBe(true);
    expect(state.player.bondEnergy).toBe(15);
    stepFrames(state, 75);
    expect(state.player.counterTimer).toBe(0);
    stepGame(state, emptyInput({ attackPressed: true }), 1 / 60);
    expect(state.cat.teamMove).toBeNull();
  });

  it('普通冲刺、后半段闪避及环境伤害不奖励反击', () => {
    const state = startNewGame(0, false);
    stepFrames(state, 1, () => emptyInput({ dashPressed: true }));
    expect(damagePlayer(state, 1, 0, {})).toBe(false);
    stepFrames(state, 5);
    expect(damagePlayer(state, 1, 0, {}, { sourceId: 500 })).toBe(false);
    expect(state.player.counterTimer).toBe(0);
    expect(state.player.bondEnergy).toBe(0);
  });

  it('协同反击也要等稻草人露出破绽', () => {
    const state = startBossRush();
    const boss = state.enemies[0];
    const hp = boss.hp;
    Object.assign(boss, { x: state.player.x + 81, state: 'telegraph', stateTimer: 1.1, scarecrowAttack: { kind: 'charge' } });
    Object.assign(state.player, { counterTimer: .8, counterTargetId: boss.id });
    const output = stepFrames(state, 16, i => emptyInput({ attackPressed: i === 0 }));
    expect(output.teamStrike).toBe(true);
    expect(output.armorBlock).toBe(true);
    expect(boss.hp).toBe(hp);
  });

  // Launch from real walkable terrain and run the full simulation, including
  // hazards and enemies. Each tuple is a local jump, not a full stage clear.
  it.each([
    [0, 8, 16, 23], [1, 59, 16, 23], [2, 168, 13, 23],
    [3, 23, 15, 23], [4, 92, 13, 23], [5, 180, 16, 23],
    [6, 18, 16, 23], [7, 56, 12, 23], [8, 144, 16, 23],
    [9, 19, 13, 23], [10, 93, 16, 23], [11, 152, 12, 23],
    [12, 17, 13, 23], [13, 76, 12, 23], [14, 169, 16, 23],
    [15, 17, 16, 23], [16, 54, 12, 19], [17, 111, 12, 23],
  ])('风铃 %i 能用走跳和一次空中接力无伤收取', (id, x, floor, lift) => {
    const s = startNewGame(Math.floor(id / 3), false);
    const bell = CHIME_ROUTES[s.level.biome].bells[id % 3];
    const surface = s.tiles[floor][x];
    expect(isSolidTile(surface) || isOneWayTile(surface)).toBe(true);
    Object.assign(s.player, { x: x * TILE_SIZE, y: floor * TILE_SIZE - s.player.h });
    Object.assign(s.cat, { x: s.player.x - 26, y: floor * TILE_SIZE - s.cat.h });
    let count = 0;
    for (let i = 0; i <= 70; i++) {
      const dx = bell.x - s.player.x - s.player.w / 2;
      const events = stepGame(s, emptyInput({
        right: dx > 2, left: dx < -2, jumpPressed: i === 0 || i === lift, jumpHeld: i !== lift - 1,
      }), 1 / 60);
      if (!count) expect(events.playerHurt).toBeUndefined();
      if (events.windChime) count++;
    }
    expect(count).toBe(1);
    expect(s.saveData.chimes).toEqual([id]);
    expect(s.player.coins).toBeGreaterThanOrEqual(70);
  });
  it.each(['stage_clear', 'start_boss', 'victory'] as const)('跳过对白保留 %s 后续动作', action => {
    const s = startNewGame(5, true);
    s.dialoguePostAction = action;
    stepGame(s, emptyInput({ skipDialogue: true }), 1 / 60);
    expect(s.dialogueQueue).toHaveLength(0);
    expect(s.dialoguePostAction).toBe('none');
    if (action === 'start_boss') expect(s).toMatchObject({ bossTriggered: true, sealUnlocked: true });
    else expect(s.mode).toBe(action);
  });
});

describe('状态切换边界', () => {
  it.each(ALL_LEVELS)('在 $shortName 的第一句对白之前，蛋蛋和 Jett 已经站稳', (level) => {
    const { player, cat, tiles } = startNewGame(level.index, true);
    expect(player.onGround).toBe(true);
    expect(player.lastSafeY).toBe(player.y);
    for (const body of [player, cat]) {
      expect((body.y + body.h) % TILE_SIZE).toBe(0);
      expect([TileType.Brick, TileType.Ground]).toContain(tiles[(body.y + body.h) / TILE_SIZE][Math.floor(body.x / TILE_SIZE)]);
    }
  });

  it.each(BOSS_RUSH_WAVES)('$title 练习开场同框，胜负后重试同一个守护者，主线进度不变', (spec) => {
    const title = createTitleState(createDefaultSaveData());
    title.saveData.campfireCheckpoint = { levelIndex: 0, tileX: 80, tileY: 15 };
    title.saveData.boughtBento = true;
    const carry = extractProgress(title);
    const before = structuredClone(carry);
    const wave = BOSS_RUSH_WAVES.indexOf(spec);
    const state = startBossPractice(wave, carry);
    stepFrames(state, 3);
    const boss = state.enemies[0];
    expect(boss.kind).toBe(spec.kind);
    for (const body of [state.player, boss]) {
      expect(body.x - state.cameraX).toBeGreaterThan(0);
      expect(body.x + body.w - state.cameraX).toBeLessThan(WORLD_VIEW_W);
    }
    state.saveData.stats.bestCombo = 300;
    state.player.coins += 123;
    state.mode = 'gameover';
    stepGame(state, emptyInput({ confirmPressed: true }), 1 / 60);
    expect(state.bossRushWave).toBe(wave);
    expect(state.player.hp).toBe(state.player.maxHp);
    state.enemies[0].alive = false;
    expect(stepGame(state, emptyInput(), 1 / 60).victory).toBe(true);
    expect(state.blessingChoices).toHaveLength(0);
    expect(state.saveData.stats.bossRushBestTime).toBeNull();
    expect(state.mode).toBe('victory');
    stepGame(state, emptyInput({ restartPressed: true }), 1 / 60);
    expect(state.enemies[0].kind).toBe(spec.kind);
    expect(state.bossRushTimer).toBe(0);
    stepGame(state, emptyInput({ homesteadPressed: true }), 1 / 60);
    expect(state.isHomestead).toBe(true);
    expect(state.practice).toBeNull();
    expect(state.saveData).toEqual(before.saveData);
    expect(carry).toEqual(before);
  });
  it('不会在敌人弹幕击倒玩家的同一帧收取线索', () => {
    const state = startNewGame(0, false);
    for (const enemy of state.enemies) enemy.alive = false;
    const clue = state.cluesOnMap[0];
    Object.assign(state.player, { x: clue.x, y: clue.y, hp: 1 });
    state.projectiles.push(makeProjectile({
      kind: 'boss_star', fromEnemy: true, x: clue.x + 7, y: clue.y + 8,
    }));

    const events = stepGame(state, emptyInput(), 1 / 60);

    expect(events.gameover).toBe(true);
    expect(state.mode).toBe('gameover');
    expect(events.clueFound).toBeUndefined();
    expect(clue.collected).toBe(false);
    expect(state.dialogueQueue).toHaveLength(0);
  });

  it('尖刺击倒玩家时不会继续踩下同一位置的机关', () => {
    const state = startNewGame(0, false);
    const plate = state.switches[0];
    const pipe = state.spikePipes[0];
    Object.assign(pipe, { x: plate.x, y: plate.y + 8, cycleOffset: 2 });
    Object.assign(state.player, { x: plate.x, y: plate.y, hp: 1 });

    const events = stepGame(state, emptyInput(), 0);

    expect(events.gameover).toBe(true);
    expect(events.switchClick).toBeUndefined();
    expect(plate.pressed).toBe(false);
  });

  it('篝火复活会清掉倒地前的抱猫、管道动画和攻击，并把镜头移回篝火', () => {
    const state = startNewGame(0, false);
    const cp = state.checkpoints[0];
    cp.lit = true;
    state.lastCheckpointId = cp.id;
    state.cameraX = state.level.widthTiles * TILE_SIZE - WORLD_VIEW_W;
    Object.assign(state.player, { hp: 1, attackTimer: 0.12, hugTimer: 0.5, isDownSlash: true,
      pipeWarpTimer: 0.3, pipeWarpPhase: 'out', pipeWarpOrigin: { x: 10, y: 20 } });
    Object.assign(state.cat, { hugTimer: 0.5, pounceTimer: 0.25, lockedEnemyId: state.enemies[0].id });
    state.slashes.push({ x: 10, y: 10, facing: 1, life: 0.5, maxLife: 0.5 });
    state.warpFlashTimer = 0.3;
    damagePlayer(state, 1, state.player.x, {});
    expect(state.mode).toBe('gameover');

    stepGame(state, emptyInput({ confirmPressed: true }), 1 / 60);

    expect(state.mode).toBe('playing');
    expect(state.player).toMatchObject({ hp: state.player.maxHp, attackTimer: 0, hugTimer: 0,
      pipeWarpTimer: 0, pipeWarpPhase: 'none', pipeWarpOrigin: null, isDownSlash: false });
    expect(state.cat).toMatchObject({ hugTimer: 0, pounceTimer: 0, lockedEnemyId: null });
    expect(state.slashes).toHaveLength(0);
    expect(state.warpFlashTimer).toBe(0);
    const screenPlayerX = state.player.x - state.cameraX;
    expect(screenPlayerX).toBeGreaterThanOrEqual(0);
    expect(screenPlayerX).toBeLessThan(WORLD_VIEW_W);
  });

  it('暂停时尖刺管道不跳过预警时段', () => {
    const state = startNewGame(0, false);
    const pipe = state.spikePipes[0];
    pipe.cycleOffset = 1.36;
    stepGame(state, emptyInput(), 0.01);
    expect(pipe.warning).toBe(false);

    stepGame(state, emptyInput({ pausePressed: true }), 0.01);
    for (let i = 0; i < 16; i++) stepGame(state, emptyInput(), 0.05);
    stepGame(state, emptyInput({ pausePressed: true }), 0.01);
    stepGame(state, emptyInput(), 0.01);
    expect(pipe.warning).toBe(false);
    expect(pipe.extended).toBe(false);
    stepGame(state, emptyInput(), 0.05);
    expect(pipe.warning).toBe(true);
  });

  it('连战切换时清除旧 Boss 的弹幕，包括弹反过的弹幕', () => {
    const state = startBossRush();
    const ownShot = makeProjectile();
    state.projectiles.push(ownShot, makeProjectile({ id: 1001, fromEnemy: true }),
      makeProjectile({ id: 1002, deflected: true }), makeProjectile({ id: 1003, life: 0 }));
    state.enemies[0].alive = false;

    stepGame(state, emptyInput(), 0);

    expect(state.bossRushWave).toBe(1);
    expect(state.projectiles).toEqual([ownShot]);
  });
});

it('就地清除过期特效，保持剩余特效的顺序和更新结果', () => {
  const state = startNewGame(0, false);
  state.mode = 'stage_clear';
  const first = { x: 10, y: 20, vx: 20, vy: 30, gravity: 100, life: 0.2, maxLife: 0.2, size: 1, color: '#fff' };
  const last = { ...first, x: 100, life: 0.4 };
  const particles = state.particles;
  const floatingTexts = state.floatingTexts;
  const slashes = state.slashes;
  particles.push(first, { ...first, life: 0.05 }, last);
  floatingTexts.push({ x: 1, y: 2, vy: 10, life: 0.3, maxLife: 0.3, text: '✦', color: '#fff' });
  slashes.push({ x: 10, y: 10, facing: 1, life: 0.04, maxLife: 0.04 });

  stepGame(state, emptyInput(), 0.05);

  expect(state.particles).toBe(particles);
  expect(state.floatingTexts).toBe(floatingTexts);
  expect(state.slashes).toBe(slashes);
  expect(particles).toEqual([first, last]);
  expect(first).toMatchObject({ x: 11, y: 21.75, vy: 35 });
  expect(first.life).toBeCloseTo(0.15);
  expect(floatingTexts[0]).toMatchObject({ y: 2.5, vy: 8.75 });
  expect(slashes).toHaveLength(0);
});

describe('篝火检查点跨局续玩', () => {
  const storageKey = 'dandan_adventure_save_v5';
  let storage: Map<string, string>;
  const setItem = vi.fn((key: string, value: string) => storage.set(key, value));

  beforeEach(() => {
    storage = new Map();
    setItem.mockClear();
    vi.stubGlobal('window', { localStorage: { getItem: (key: string) => storage.get(key), setItem } });
  });

  afterEach(() => vi.unstubAllGlobals());

  function lightCampfire(state: ReturnType<typeof startNewGame>, index: number) {
    const cp = state.checkpoints[index];
    state.player.x = cp.tileX * TILE_SIZE;
    state.player.y = cp.tileY * TILE_SIZE - 4;
    const events = stepFrames(state, 1);
    expect(events.checkpointLit).toBe(true);
    return { levelIndex: state.levelIndex, tileX: cp.tileX, tileY: cp.tileY };
  }

  function continueFromTitle(state = createTitleState()) {
    stepFrames(state, 1, () => emptyInput({ confirmPressed: true }));
    return state;
  }

  it('旧版存档从线索决定的关卡起点继续', () => {
    const oldSave = createDefaultSaveData();
    oldSave.clues = ['straw_hat'];
    oldSave.coins = 123;
    persistSaveData(oldSave);
    setItem.mockClear();

    expect(loadSaveData()).toEqual(oldSave);
    expect(setItem).not.toHaveBeenCalled();
    const state = continueFromTitle();
    expect(state.levelIndex).toBe(1);
    expect(state.lastCheckpointId).toBeNull();
    expect(state.player.x).toBe(state.level.spawnTile.x * TILE_SIZE);
    expect(state.player.coins).toBe(123);
  });

  it('保存最近激活的篝火，刷新后恢复玩家、小猫和相机', () => {
    const playing = startNewGame(2, false);
    const first = lightCampfire(playing, 0);
    expect(loadSaveData().campfireCheckpoint).toEqual(first);
    playing.player.hp = 3;
    const checkpoint = lightCampfire(playing, 1);
    expect(loadSaveData().campfireCheckpoint).toEqual(checkpoint);
    setItem.mockClear();
    stepFrames(playing, 2);
    expect(setItem).not.toHaveBeenCalled();

    const resumed = continueFromTitle();
    expect(resumed.levelIndex).toBe(2);
    expect(resumed.player).toMatchObject({
      x: checkpoint.tileX * TILE_SIZE,
      y: checkpoint.tileY * TILE_SIZE - 4,
      vx: 0, vy: 0, facing: 1, hp: resumed.player.maxHp,
    });
    expect(resumed.cat.x).toBeLessThan(resumed.player.x);
    expect(resumed.cameraX).toBeGreaterThan(0);
    expect(resumed.player.x - resumed.cameraX).toBeLessThan(WORLD_VIEW_W);
    expect(resumed.player.y - resumed.cameraY).toBeLessThan(WORLD_VIEW_H);
    expect(resumed.checkpoints.filter((cp) => cp.lit)).toEqual([resumed.checkpoints[1]]);
    expect(resumed.lastCheckpointId).toBe(resumed.checkpoints[1].id);
    expect(resumed.dialogueQueue).toHaveLength(0);
    expect(resumed.bossTriggered).toBe(false);

    resumed.mode = 'gameover';
    resumed.player.hp = 0;
    resumed.player.x += 100;
    stepFrames(resumed, 1, () => emptyInput({ confirmPressed: true }));
    expect(resumed.mode).toBe('playing');
    expect(resumed.player.hp).toBe(resumed.player.maxHp);
    expect(resumed.player.x).toBe(checkpoint.tileX * TILE_SIZE);
    expect(loadSaveData().campfireCheckpoint).toEqual(checkpoint);
  });

  it('越过终关封印后的篝火可以重新进入 Boss 战，救回小井时清除检查点', () => {
    const state = startNewGame(5, false);
    state.player.clues = [...ALL_CLUE_IDS];
    state.sealUnlocked = true;
    const checkpoint = lightCampfire(state, 2);
    expect(loadSaveData().campfireCheckpoint).toEqual(checkpoint);

    const resumed = continueFromTitle();
    expect(resumed.sealUnlocked).toBe(true);
    expect(resumed.bossTriggered).toBe(false);
    stepFrames(resumed, 2);
    expect(resumed.player.x).toBe(checkpoint.tileX * TILE_SIZE);
    resumed.player.x = (resumed.level.bossArenaStartTileX! + 2) * TILE_SIZE;
    expect(stepFrames(resumed, 1).bossIntro).toBe(true);

    resumed.xiaoJingRescueReady = true;
    resumed.bossTriggered = false;
    resumed.player.x = resumed.xiaoJingPos!.x;
    resumed.player.y = resumed.xiaoJingPos!.y;
    expect(stepFrames(resumed, 1, () => emptyInput({ interactPressed: true })).rescueXiaoJing).toBe(true);
    expect(loadSaveData().xiaoJingRescued).toBe(true);
    expect(loadSaveData().campfireCheckpoint).toBeUndefined();
  });

  it.each([false, true])('收集过关线索后立即清除检查点（重玩：%s）', (replay) => {
    const state = startNewGame(0, false);
    if (replay) state.player.clues.push('straw_hat');
    lightCampfire(state, 0);
    state.enemies.find((enemy) => enemy.kind === state.level.stageBossKind)!.alive = false;
    state.player.x = state.cluesOnMap[0].x;
    state.player.y = state.cluesOnMap[0].y;
    expect(stepFrames(state, 1).clueFound).toBe(true);
    expect(state.dialoguePostAction).toBe('stage_clear');
    expect(loadSaveData().campfireCheckpoint).toBeUndefined();
    expect(createTitleState().selectedTitleLevel).toBe(1);
  });

  it('中途连战后可从原来的篝火继续，只有主线祝福回到主线', () => {
    const playing = startNewGame(2, false);
    const checkpoint = lightCampfire(playing, 0);
    playing.player.blessings = ['iron_shell'];
    const rush = startBossRush(extractProgress(playing));
    expect(rush.lastCheckpointId).toBeNull();
    expect(rush.player.blessings).toEqual([]);
    expect(rush.player.maxHp).toBe(10);
    rush.blessingChoices = ['jett_frenzy'];
    applyBlessingChoice(rush, 0, {});
    expect(rush.player.blessings).toEqual(['jett_frenzy']);
    const back = extractProgress(rush);
    const continued = startSelectedTitleLevel(createTitleState(back.saveData, back));
    expect(continued.player.blessings).toEqual(['iron_shell']);
    expect(continued.player.maxHp).toBe(12);
    expect(continued.player.x).toBe(checkpoint.tileX * TILE_SIZE);
    expect(loadSaveData().campfireCheckpoint).toEqual(checkpoint);
    expect(continueFromTitle().player.x).toBe(checkpoint.tileX * TILE_SIZE);
  });

  it.each(['title', 'homestead', 'restart'] as const)('从 %s 开始新一局会清除旧检查点', (entry) => {
    const playing = startNewGame(2, false);
    const checkpoint = lightCampfire(playing, 0);
    let fresh;
    if (entry === 'title') {
      const title = createTitleState();
      stepFrames(title, 1, () => emptyInput({ selectLevelIndex: 3, confirmPressed: true }));
      expect(title.levelIndex).toBe(3);
      fresh = title;
    } else if (entry === 'homestead') {
      const home = enterHomestead(extractProgress(playing));
      expect(loadSaveData().campfireCheckpoint).toEqual(checkpoint);
      fresh = startNewGame(2, false, extractProgress(home));
    } else {
      playing.mode = 'gameover';
      stepFrames(playing, 1, () => emptyInput({ restartPressed: true }));
      fresh = playing;
    }
    expect(fresh.player.x).toBe(fresh.level.spawnTile.x * TILE_SIZE);
    expect(fresh.lastCheckpointId).toBeNull();
    expect(loadSaveData().campfireCheckpoint).toBeUndefined();
  });

  it.each([
    { levelIndex: 99, tileX: 84, tileY: 15 },
    { levelIndex: 2, tileX: -20, tileY: 15 },
    { levelIndex: 2, tileX: 84, tileY: 14 },
    { levelIndex: 2, tileX: '84', tileY: 15 },
    { levelIndex: 5, tileX: 190, tileY: 15 },
    null,
  ])('清理无效篝火 %j 并退回关卡起点', (campfireCheckpoint) => {
    storage.set(storageKey, JSON.stringify({
      ...createDefaultSaveData(),
      clues: ['straw_hat'],
      campfireCheckpoint,
    }));
    const resumed = continueFromTitle();
    expect(resumed.levelIndex).toBe(1);
    expect(resumed.player.x).toBe(resumed.level.spawnTile.x * TILE_SIZE);
    expect(JSON.parse(storage.get(storageKey)!).campfireCheckpoint).toBeUndefined();
  });
});

describe('《蛋蛋闯关记》v5.0 终极完全版全面测试', () => {
  it('具备 6 个独立关卡（每关至少 2 处篝火和 1 条线索），并支持跨关自由选关保留进度', () => {
    expect(ALL_LEVELS.length).toBe(6);
    expect(ALL_LEVELS.map((l) => l.biome)).toEqual([
      'farm',
      'dock',
      'forest',
      'mine',
      'volcano',
      'ruins',
    ]);

    const seenClues = new Set<string>();
    for (const lvl of ALL_LEVELS) {
      expect(lvl.widthTiles).toBeGreaterThanOrEqual(230);
      expect(lvl.checkpoints.length).toBeGreaterThanOrEqual(2);
      expect(lvl.clues.length).toBe(1);
      seenClues.add(lvl.clues[0].clueId);
    }
    expect(seenClues.size).toBe(6);

    // Cross-stage persistent progress retention
    const s1 = startNewGame(0, false);
    s1.player.clues.push('straw_hat');
    s1.player.weapons = ['sword', 'slingshot'];
    const carry = extractProgress(s1);
    const s2 = startNewGame(1, false, carry);
    expect(s2.player.clues).toContain('straw_hat');
    expect(s2.player.weapons).toEqual(['sword', 'slingshot']);
  });

  it.each([0, 1, 2, 3, 4])('故事关卡 %i 必须击败守关 Boss 才能拿线索通关', (index) => {
    const state = startNewGame(index, false);
    const clue = state.cluesOnMap[0];
    const boss = state.enemies.find((enemy) => enemy.kind === state.level.stageBossKind)!;
    state.player.x = clue.x;
    state.player.y = clue.y;
    stepFrames(state, 2);
    expect(state.bossTriggered).toBe(true);
    expect(clue.collected).toBe(false);
    expect(state.dialogueQueue).toHaveLength(0);

    boss.state = boss.kind === 'boss_crab' ? 'staggered' : 'recover';
    crackWard(state, boss, {}, true);
    damageEnemy(state, boss, 120, 1, null, {});
    if (state.blessingChoices.length) applyBlessingChoice(state, 0, {});
    const coinsAfterBoss = state.player.coins;
    const clearsBeforeClue = state.saveData.stats.stagesCleared;
    stepFrames(state, 16);
    expect(state.player.clues).toContain(clue.clueId);
    expect(clue.collected).toBe(true);
    expect(state.saveData.stats.stagesCleared).toBe(clearsBeforeClue + 1);
    expect(state.player.coins).toBeGreaterThan(coinsAfterBoss);
    stepFrames(state, 20, () => emptyInput({ confirmPressed: true }));
    expect(state.mode).toBe('stage_clear');

    const replay = startNewGame(index, false, extractProgress(state));
    const replayClue = replay.cluesOnMap[0];
    const replayBoss = replay.enemies.find((enemy) => enemy.kind === replay.level.stageBossKind)!;
    const replayClears = replay.saveData.stats.stagesCleared;
    replay.player.x = replayClue.x;
    replay.player.y = replayClue.y;
    stepFrames(replay, 2);
    expect(replayClue.collected).toBe(false);
    replayBoss.state = replayBoss.kind === 'boss_crab' ? 'staggered' : 'recover';
    crackWard(replay, replayBoss, {}, true);
    damageEnemy(replay, replayBoss, 120, 1, null, {});
    if (replay.blessingChoices.length) applyBlessingChoice(replay, 0, {});
    const replayCoins = replay.player.coins;
    stepFrames(replay, 36, () => emptyInput({ confirmPressed: true }));
    expect(replay.mode).toBe('stage_clear');
    expect(replay.player.clues.filter((id) => id === clue.clueId)).toHaveLength(1);
    expect(replay.player.coins).toBe(replayCoins);
    expect(replay.saveData.stats.stagesCleared).toBe(replayClears);
  });

  it('稻草人提前亮出冲锋方向和南瓜落点，收招时解除护甲', () => {
    const state = startNewGame(0, false);
    const boss = state.enemies.find((enemy) => enemy.kind === 'boss_scarecrow')!;
    state.enemies = [boss];
    state.bossTriggered = true;
    state.player.x = boss.x - 80;
    state.player.y = 16 * TILE_SIZE - state.player.h;
    boss.stateTimer = 0;
    expect(stepGame(state, emptyInput(), 1 / 60).scarecrowWindup).toBe('charge');
    expect(boss.facing).toBe(-1);
    state.player.x = boss.x + 60;
    damageEnemy(state, boss, 6, 1, null, {});
    expect(boss.hp).toBe(boss.maxHp);
    stepFrames(state, 47);
    expect(boss.state).toBe('charge');
    expect(boss.vx).toBeLessThan(0);
    stepFrames(state, 48);
    expect(boss.state).toBe('recover');
    damageEnemy(state, boss, 6, 1, null, {});
    expect(boss.hp).toBe(boss.maxHp - 6);

    const events = stepFrames(state, 111);
    expect(events.scarecrowWindup).toBe('toss');
    const attack = boss.scarecrowAttack;
    expect(attack?.kind).toBe('toss');
    if (attack?.kind !== 'toss') throw new Error('Expected a pumpkin windup');
    expect(attack.landings).toHaveLength(3);
    state.player.x -= 64;
    stepFrames(state, 46);
    expect(state.projectiles.filter((p) => p.kind === 'enemy_pumpkin').map((p) => p.x))
      .toEqual(attack.landings.map((target) => target.x));
  });

  it('站到农场邮箱旁可以读信，读完回到第一关', () => {
    const state = startNewGame(0, false);
    const mailbox = state.level.props.find((prop) => prop.kind === 'mailbox')!;
    state.player.x = mailbox.x;
    state.player.y = mailbox.y - state.player.h;
    stepGame(state, emptyInput({ interactPressed: true }), 1 / 60);
    expect(state.dialogueQueue[0].speaker).toBe('letter');
    stepFrames(state, 8, () => emptyInput({ confirmPressed: true }));
    expect(state.dialogueQueue).toHaveLength(0);
    expect(state.mode).toBe('playing');
  });

  it('蟹船长挡住正面攻击，背后受击，反弹它的浪可以打歪钳盾', () => {
    const state = startNewGame(1, false);
    const captain = state.enemies.find((enemy) => enemy.kind === 'boss_crab')!;
    const { player } = state;
    state.enemies = [captain];
    state.bossTriggered = true;
    player.x = captain.x - 110;
    player.y = 16 * TILE_SIZE - player.h;
    expect(damageEnemy(state, captain, 4, 1, null, {})).toBe(false);
    expect(captain.hp).toBe(captain.maxHp);
    expect(damageEnemy(state, captain, 4, -1, null, {})).toBe(true);
    expect(captain.hp).toBe(captain.maxHp - 4);

    stepFrames(state, 12);
    captain.stateTimer = 0;
    const warning = stepGame(state, emptyInput(), 1 / 60);
    expect(warning.captainWindup).toBe('slam');
    const attack = captain.captainAttack;
    if (attack?.kind !== 'slam') throw new Error('Expected a slam warning');
    expect(attack.landingY).toBe(16 * TILE_SIZE);
    const left = state.level.bossArenaStartTileX! * TILE_SIZE;
    player.x = left;
    const waves = () => state.projectiles.filter((p) => p.kind === 'sea_wave');
    for (let frame = 0; frame < 120 && waves().length === 0; frame++) {
      stepGame(state, emptyInput(), 1 / 60);
    }
    expect(Math.abs(captain.x + captain.w / 2 - attack.landingX)).toBeLessThan(6);
    expect(waves()).toHaveLength(2);

    const leftWave = waves().find((p) => p.vx < 0)!;
    player.x = leftWave.x - 42;
    player.y = 16 * TILE_SIZE - player.h;
    player.facing = 1;
    const events = stepFrames(state, 40, (i) => emptyInput({ attackPressed: i % 6 === 0 }));
    expect(events.deflect).toBe(true);
    expect(events.captainStagger).toBe(true);
    expect(captain.state).toBe('staggered');
    expect(captain.hp).toBeLessThanOrEqual(captain.maxHp - 8);
    expect(damageEnemy(state, captain, 4, 1, null, {})).toBe(true);
  });

  it.each([
    { stayOnPlatform: false, floorHurts: true, canopyHurts: false },
    { stayOnPlatform: true, floorHurts: false, canopyHurts: true },
  ])('孢子切换高度，落脚位置会改变能否躲开攻击 $stayOnPlatform', (scenario) => {
    const state = startNewGame(2, false);
    const queen = state.enemies.find((enemy) => enemy.kind === 'boss_mushroom')!;
    state.enemies = [queen];
    state.bossTriggered = true;
    queen.stateTimer = 0;
    const platform = scenario.stayOnPlatform ? 13 : 16;
    state.player.x = 214 * TILE_SIZE;
    state.player.y = platform * TILE_SIZE - state.player.h;
    const floor = stepGame(state, emptyInput(), 1 / 60);
    expect(floor.queenWindup).toBe('floor');
    expect(state.projectiles).toHaveLength(0);
    const floorEvents = stepFrames(state, 160);
    expect(Boolean(floorEvents.playerHurt)).toBe(scenario.floorHurts);

    let canopyWarning: GameAudioEvents = {};
    for (let frame = 0; frame < 140 && !canopyWarning.queenWindup; frame++) {
      canopyWarning = stepGame(state, emptyInput(), 1 / 60);
    }
    expect(canopyWarning.queenWindup).toBe('canopy');
    state.player.x = 214 * TILE_SIZE;
    state.player.y = platform * TILE_SIZE - state.player.h;
    state.player.vx = 0;
    state.player.vy = 0;
    const canopyEvents = stepFrames(state, 192);
    expect(Boolean(canopyEvents.playerHurt)).toBe(scenario.canopyHurts);
  });

  it('傀儡等到入场后才锁定重落点，诱导砸中裂晶会延长反击时间', () => {
    const state = startNewGame(3, false);
    const golem = state.enemies.find((enemy) => enemy.kind === 'rock_golem')!;
    const seam = state.level.props.find((prop) => prop.kind === 'crystal_seam')!;
    state.enemies = [golem];
    state.cat.assistCooldown = 40;
    const { player } = state;
    const golemSpawnX = golem.x;
    player.x = 189 * TILE_SIZE;
    player.y = 16 * TILE_SIZE - player.h;
    stepFrames(state, 125);
    expect(golem.x).toBe(golemSpawnX);
    expect(state.projectiles).toHaveLength(0);
    expect(damageEnemy(state, golem, 4, 1, null, {})).toBe(false);

    player.x = seam.x + 8 - player.w / 2;
    const entry = stepGame(state, emptyInput(), 1 / 60);
    expect(entry.bossIntro).toBe(true);
    expect(state.checkpoints.find((cp) => cp.id === state.lastCheckpointId)?.tileX).toBe(188);
    stepFrames(state, 68);
    expect(golem.golemAttack).toBeUndefined();
    for (let frame = 0; frame < 110 && !golem.golemAttack; frame++) {
      stepGame(state, emptyInput(), 1 / 60);
    }

    const attack = golem.golemAttack;
    if (attack?.kind !== 'slam') throw new Error('Expected the first slam warning');
    expect(attack.impact).toEqual({ x: seam.x + 8, y: seam.y });
    expect(attack.onSeam).toBe(true);
    expect(damageEnemy(state, golem, 4, 1, null, {})).toBe(true);
    expect(golem.hp).toBe(golem.maxHp - 1);
    player.x += 112;
    state.cameraY = 104;
    let impact: GameAudioEvents = {};
    for (let frame = 0; frame < 105 && !impact.golemSeam; frame++) {
      impact = stepGame(state, emptyInput(), 1 / 60);
    }
    expect(impact.golemSeam).toBe(true);
    expect(golem.state).toBe('staggered');
    expect(golem.stateTimer).toBeGreaterThan(2);
    expect(Math.abs(golem.x + golem.w / 2 - attack.impact.x)).toBeLessThan(8);
    expect(state.projectiles.some((p) => p.kind === 'stalactite')).toBe(false);
    damageEnemy(state, golem, 4, 1, null, {});
    expect(golem.hp).toBe(golem.maxHp - 8);
  });

  it('普通重落让落石沿预警位置下坠，移动角色或镜头不会带偏落点', () => {
    const state = startNewGame(3, false);
    const golem = state.enemies.find((enemy) => enemy.kind === 'rock_golem')!;
    state.enemies = [golem];
    state.cat.assistCooldown = 40;
    state.bossTriggered = true;
    const { player } = state;
    player.x = 201 * TILE_SIZE;
    player.y = 16 * TILE_SIZE - player.h;
    golem.stateTimer = 0;
    expect(stepGame(state, emptyInput(), 1 / 60).golemWindup).toBe('slam');
    const attack = golem.golemAttack;
    if (attack?.kind !== 'slam') throw new Error('Expected slam');
    expect(attack.onSeam).toBe(false);
    expect(attack.drops).toHaveLength(2);
    player.x += 126;
    state.cameraY = 104;
    let impact: GameAudioEvents = {};
    for (let frame = 0; frame < 110 && !impact.bossSlam; frame++) {
      impact = stepGame(state, emptyInput(), 1 / 60);
    }
    expect(impact.bossSlam).toBe(true);
    expect(impact.golemSeam).toBe(false);
    const shards = state.projectiles.filter((p) => p.kind === 'stalactite');
    expect(shards.map((p) => p.x)).toEqual(attack.drops.map((drop) => drop.x));
    shards.forEach((shard, i) =>
      expect(shard.y - shard.vy / 60).toBeCloseTo(attack.drops[i].y - 82)
    );
  });

  it('Boss 连战在傀儡一局加入裂晶，下一战移走它们', () => {
    const state = startBossRush();
    spawnBossRushWave(state, 3, {});
    expect(state.level.props.filter((prop) => prop.kind === 'crystal_seam')).toHaveLength(2);
    spawnBossRushWave(state, 4, {});
    expect(state.level.props.some((prop) => prop.kind === 'crystal_seam')).toBe(false);
  });

  it('跑动连击保留短促前冲，移动速度不会随按键次数持续累积', () => {
    const state = startNewGame(0, false);
    state.enemies = [];
    let topSpeed = 0;
    for (let frame = 0; frame < 100; frame++) {
      stepGame(state, emptyInput({ right: true, attackPressed: frame % 5 === 0 }), 1 / 60);
      topSpeed = Math.max(topSpeed, state.player.vx);
    }
    expect(topSpeed).toBeGreaterThan(PLAYER_SPEED);
    expect(topSpeed).toBeLessThanOrEqual(PLAYER_SPEED + 68);
  });

  it('木剑命中停顿时按一次攻击，恢复后接出一段连击', () => {
    const state = startNewGame(0, false);
    stepFrames(state, 20);
    state.cat.assistCooldown = 30;
    const target = state.enemies[0];
    target.hp = 20;
    target.x = state.player.x + state.player.w + 7;
    target.y = state.player.y + state.player.h - target.h;
    target.vx = 0;

    const opening = stepFrames(state, 3, (frame) => emptyInput({ attackPressed: frame === 0 }));
    expect(opening.hitEnemy).toBe(true);
    expect(state.hitStopTimer).toBeGreaterThan(0);
    const queued = stepGame(state, emptyInput({ attackPressed: true }), 1 / 60);
    expect(queued.slash).toBeUndefined();
    expect(stepFrames(state, 18).slash).toBe(true);
    expect(state.player.meleeComboStep).toBe(2);
    expect(stepFrames(state, 15).slashFinisher).toBeUndefined();
    expect(state.player.meleeComboStep).toBe(2);
  });

  it('停顿结束才冲刺，并记住按下时的方向', () => {
    const state = startNewGame(0, false);
    state.enemies = [];
    stepFrames(state, 20);
    state.hitStopTimer = 0.14;
    const queued = stepGame(state, emptyInput({ left: true, dashPressed: true }), 1 / 60);
    expect(queued.dash).toBeUndefined();
    const recovered = stepFrames(state, 10);
    expect(recovered.dash).toBe(true);
    expect(state.player.vx).toBeLessThan(0);
  });

  it('在地面冲刺收尾前按跳跃，冲刺一结束就跳', () => {
    const state = startNewGame(0, false);
    state.enemies = [];
    stepFrames(state, 20);
    const dash = stepGame(state, emptyInput({ dashPressed: true, right: true }), 1 / 60);
    expect(dash.dash).toBe(true);
    stepFrames(state, 5);
    expect(state.player.dashTimer).toBeGreaterThan(0);
    const queued = stepGame(state, emptyInput({ jumpPressed: true, jumpHeld: true }), 1 / 60);
    expect(queued.jump).toBeUndefined();
    expect(stepFrames(state, 7, () => emptyInput({ jumpHeld: true })).jump).toBe(true);
    expect(state.player.vy).toBeLessThan(0);
  });

  it('过早按下的攻击和暂停前排队的攻击都不会延后触发', () => {
    const state = startNewGame(0, false);
    state.enemies = [];
    stepFrames(state, 20);
    state.player.attackCooldown = 0.4;
    expect(stepGame(state, emptyInput({ attackPressed: true }), 1 / 60).slash).toBeUndefined();
    expect(stepFrames(state, 28).slash).toBeUndefined();

    state.player.attackCooldown = 0.1;
    stepGame(state, emptyInput({ attackPressed: true }), 1 / 60);
    stepGame(state, emptyInput({ pausePressed: true }), 1 / 60);
    stepGame(state, emptyInput({ pausePressed: true }), 1 / 60);
    expect(state.mode).toBe('playing');
    expect(stepFrames(state, 12).slash).toBeUndefined();
  });

  it('三段近战连击、空中 S+J 下劈弹跳、Shift 冲刺与 COMBO 计数器正常工作', () => {
    const state = startNewGame(0, false);
    stepFrames(state, 20);
    state.cat.assistCooldown = 30;

    // Shift dash moves fast & triggers dash event
    const startX = state.player.x;
    const dashEv = stepFrames(state, 10, (i) => emptyInput({ dashPressed: i === 0, right: true }));
    expect(dashEv.dash).toBe(true);
    expect(state.player.x).toBeGreaterThan(startX + 35);

    // 3-Hit Combo on a tough enemy
    const target = state.enemies[0];
    target.hp = 20;
    target.maxHp = 20;
    const placeEnemy = () => {
      target.x = state.player.x + state.player.w + 8;
      target.y = state.player.y + state.player.h - target.h;
      target.vx = 0;
    };

    // Hit 1
    placeEnemy();
    stepFrames(state, 20, (i) => emptyInput({ attackPressed: i === 0 }));
    expect(state.player.meleeComboStep).toBe(1);

    // Hit 2
    placeEnemy();
    stepFrames(state, 20, (i) => emptyInput({ attackPressed: i === 0 }));
    expect(state.player.meleeComboStep).toBe(2);

    // Hit 3 (Finisher!)
    placeEnemy();
    const finEv = stepFrames(state, 20, (i) => emptyInput({ attackPressed: i === 0 }));
    expect(finEv.slashFinisher).toBe(true);
    expect(state.player.comboCount).toBeGreaterThanOrEqual(3);

    // Air Down-Slash Pogo off enemy!
    state.player.onGround = false;
    state.player.y -= 28;
    state.player.vy = 60;
    state.player.attackCooldown = 0;
    state.player.attackTimer = 0;
    target.x = state.player.x;
    target.y = state.player.y + state.player.h + 4;
    const pogoEv = stepFrames(state, 5, (i) =>
      emptyInput({ downHeld: true, attackPressed: i === 0 })
    );
    expect(pogoEv.pogoBounce).toBe(true);
    expect(state.player.vy).toBeLessThan(-180);
  });

  it('双武器槽装备、石座换装与全部 6 把特色武器（含回旋镖、重锤眩晕、南瓜炮爆炸）均可正常运作', () => {
    const state = startNewGame(0, false);
    stepFrames(state, 20);
    state.cat.assistCooldown = 30;
    expect(state.player.weapons).toEqual(['sword', null]);

    // Walk over Stage 1 Slingshot pedestal -> auto-equips into Slot 2!
    const ped = state.weaponPedestals[0];
    state.player.x = ped.x;
    state.player.y = ped.y;
    const eqEv = stepGame(state, emptyInput(), 1 / 60);
    expect(eqEv.weaponPickup).toBe(true);
    expect(state.player.weapons).toEqual(['sword', 'slingshot']);
    expect(getActiveWeapon(state.player)).toBe('slingshot');

    // Toggle back to Slot 1 via Q
    stepGame(state, emptyInput({ switchWeaponPressed: true }), 1 / 60);
    expect(getActiveWeapon(state.player)).toBe('sword');

    // Swap active weapon when both slots full using F on a new pedestal
    state.weaponPedestals.push({
      id: 9001,
      weapon: 'boomerang',
      x: state.player.x,
      y: state.player.y,
      w: 16,
      h: 16,
      bobPhase: 0,
      pickedUp: false,
    });
    const swapEv = stepGame(state, emptyInput({ interactPressed: true }), 1 / 60);
    expect(swapEv.weaponPickup).toBe(true);
    expect(getActiveWeapon(state.player)).toBe('boomerang');
    // Old sword stays on pedestal!
    expect(state.weaponPedestals.find((p) => p.id === 9001)!.weapon).toBe('sword');
    expect(state.saveData.loadout).toEqual(state.player.weapons);
    expect(state.saveData.activeSlot).toBe(state.player.activeSlot);

    // Throw Boomerang -> goes out and reverses to returning=true!
    const boomEv = stepFrames(state, 42, (i) => emptyInput({ attackPressed: i === 0 }));
    expect(boomEv.throwBoomerang).toBe(true);
    const activeBoom = state.projectiles.find((p) => p.kind === 'boomerang');
    if (activeBoom) expect(activeBoom.returning).toBe(true);

    // Test Quake Hammer Stun!
    state.player.weapons[0] = 'hammer';
    state.player.activeSlot = 0;
    state.player.attackCooldown = 0;
    state.player.attackTimer = 0;
    const target = state.enemies[0];
    target.hp = 15;
    target.x = state.player.x + state.player.w + 8;
    target.y = state.player.y + state.player.h - target.h;
    const hamEv = stepFrames(state, 8, (i) => emptyInput({ attackPressed: i === 0 }));
    expect(hamEv.hammerSlam).toBe(true);
    expect(target.stunTimer).toBeGreaterThan(0.5);

    // Test Explosive Pumpkin Cannon AOE! (clear hammer hit-stop first)
    stepFrames(state, 8);
    state.player.weapons[0] = 'pumpkin';
    state.player.attackCooldown = 0;
    state.player.attackTimer = 0;
    target.x = state.player.x + 48;
    target.y = state.player.y - 4;
    const hpBefore = target.hp;
    const pumpEv = stepFrames(state, 28, (i) => emptyInput({ attackPressed: i === 0 }));
    expect(pumpEv.pumpkinShoot).toBe(true);
    expect(pumpEv.explosion).toBe(true);
    expect(target.hp).toBeLessThan(hpBefore);
  });

  it('马里奥传送管道、踩踏开关、上升气流、可砸碎木桶与第一关 Jett 随行引导均生效', () => {
    const state = startNewGame(0, false);
    stepFrames(state, 20);
    state.cat.assistCooldown = 30;

    // 1. Subtle Jett guidance triggers on walking through Stage 1 start
    state.player.x = 7 * TILE_SIZE;
    stepGame(state, emptyInput(), 1 / 60);
    expect(state.cat.speechText.length).toBeGreaterThan(5);

    // 2. Mario Warp Pipe: stand on entrance pipe and press Down (S)
    const pipe = state.pipes[0];
    state.player.x = pipe.x + 4;
    state.player.y = pipe.y - state.player.h;
    state.player.onGround = true;
    const warpEv = stepGame(state, emptyInput({ downPressed: true, downHeld: true }), 1 / 60);
    expect(warpEv.pipeWarp).toBe(true);
    expect(Math.abs(state.player.x - pipe.destX)).toBeLessThan(12);

    // 3. Pressure Plate Switch extends hidden bridge tiles
    const sw = state.switches[0];
    const firstBridge = sw.bridgeTiles[0];
    expect(state.tiles[firstBridge.ty][firstBridge.tx]).toBe(TileType.Air);
    state.player.x = sw.x;
    state.player.y = sw.y - 8;
    const swEv = stepGame(state, emptyInput(), 1 / 60);
    expect(swEv.switchClick).toBe(true);
    expect(sw.pressed).toBe(true);
    expect(state.tiles[firstBridge.ty][firstBridge.tx]).toBe(TileType.OneWayWood);

    // 4. Updraft Wind lifts player upward
    const up = state.updrafts[0];
    state.player.x = up.x + 8;
    state.player.y = up.y + up.h - 24;
    state.player.vy = 0;
    stepFrames(state, 10);
    expect(state.player.vy).toBeLessThan(-40);

    // 5. Breakable barrel smashes on sword strike & awards coins
    const barrel = state.breakables[0];
    state.player.x = barrel.x - state.player.w - 4;
    state.player.y = barrel.y;
    state.player.facing = 1;
    state.player.attackCooldown = 0;
    state.player.attackTimer = 0;
    const brEv = stepFrames(state, 8, (i) => emptyInput({ attackPressed: i === 0 }));
    expect(brEv.crateBreak).toBe(true);
    expect(barrel.broken).toBe(true);
  });

  it('不死图腾原地复活、Jett 揣手手与拥抱、以及第四关岩石傀儡掉落震地重锤', () => {
    const s4 = startNewGame(3, false); // Stage 4: Crystal Mine
    stepFrames(s4, 15);
    const golem = s4.enemies.find((e) => e.kind === 'rock_golem')!;
    expect(golem).toBeDefined();

    // Defeat Rock Golem -> drops Quake Hammer pedestal + opens 3-choose-1 Roguelike Blessing!
    const ev = {};
    s4.bossTriggered = true;
    golem.state = 'recover';
    damageEnemy(s4, golem, 40, 1, null, ev);
    expect(golem.alive).toBe(false);
    expect(s4.weaponPedestals.some((p) => p.weapon === 'hammer')).toBe(true);
    expect(s4.blessingChoices.length).toBe(3);
    applyBlessingChoice(s4, 0, {});
    expect(s4.blessingChoices.length).toBe(0);

    // Advance past golem kill hit-stop before testing Totem Revive!
    stepFrames(s4, 12);
    s4.cat.assistCooldown = 30;
    s4.player.hasTotem = true;
    s4.player.hp = 1;
    s4.player.invulnTimer = 0;
    const enemy = s4.enemies.find((e) => e.alive)!;
    enemy.x = s4.player.x + 2;
    enemy.y = s4.player.y + 2;
    const revEv = stepGame(s4, emptyInput(), 1 / 60);
    expect(revEv.totemRevive).toBe(true);
    expect(s4.mode).toBe('playing');
    expect(s4.player.hasTotem).toBe(false);
    expect(s4.player.hp).toBeGreaterThanOrEqual(7);

    // Jett hug & autonomous loafing (advance past Totem revival hit-stop first)
    stepFrames(s4, 14);
    for (const e of s4.enemies) e.alive = false;
    s4.player.invulnTimer = 0;
    const hugEv = stepGame(s4, emptyInput({ interactPressed: true }), 1 / 60);
    expect(hugEv.catPurr).toBe(true);
    stepFrames(s4, 300);
    expect(['loaf', 'stretch', 'groom', 'wander']).toContain(s4.cat.idleAction);
  });

  it('集齐六条线索解封，打败三形态后走到小井面前解救，再回农舍', () => {
    const s6 = startNewGame(5, false);
    const sealX = s6.level.sealPedestalTileX! * TILE_SIZE;
    s6.player.x = sealX - 10;
    s6.player.y = 15 * TILE_SIZE;

    // 5/6 clues still blocked
    s6.player.clues = ALL_CLUE_IDS.slice(0, 5);
    stepGame(s6, emptyInput({ interactPressed: true }), 1 / 60);
    expect(s6.sealUnlocked).toBe(false);
    s6.dialogueQueue = [];

    // 6/6 clues unlocks Seal Pedestal!
    s6.player.clues = [...ALL_CLUE_IDS];
    const openEv = stepGame(s6, emptyInput({ interactPressed: true }), 1 / 60);
    expect(openEv.sealOpen).toBe(true);
    while (s6.dialogueQueue.length > 0) {
      stepGame(s6, emptyInput({ confirmPressed: true }), 1 / 60);
    }
    expect(s6.sealUnlocked).toBe(true);
    expect(s6.bossTriggered).toBe(true);

    const boss = s6.enemies.find((e) => e.kind === 'boss_slime')!;
    crackWard(s6, boss, {}, true);
    damageEnemy(s6, boss, 40, 1, null, {});
    expect(boss.phase).toBe(2);
    s6.dialogueQueue = [];
    crackWard(s6, boss, {}, true);
    damageEnemy(s6, boss, 40, 1, null, {});
    expect(boss.phase).toBe(3);
    s6.dialogueQueue = [];
    crackWard(s6, boss, {}, true);
    damageEnemy(s6, boss, 50, 1, null, {});
    expect(boss.alive).toBe(false);
    expect(s6.xiaoJingRescueReady).toBe(true);
    expect(s6.xiaoJingFreed).toBe(false);
    stepFrames(s6, 14, () => emptyInput({ interactPressed: true }));
    expect(s6.dialogueQueue).toHaveLength(0);

    s6.player.x = s6.xiaoJingPos!.x - 10;
    s6.player.y = 16 * TILE_SIZE - s6.player.h;
    expect(stepGame(s6, emptyInput({ interactPressed: true, right: true }), 1 / 60).rescueXiaoJing).toBe(true);
    expect(s6.xiaoJingFreed).toBe(true);

    const script = s6.dialogueQueue.map((d) => d.text).join('\n');
    expect(script).toContain('你不要一直说，一直说。');
    expect(script).toContain('下次不来救你了。');

    while (s6.dialogueQueue.length > 0) {
      stepGame(s6, emptyInput({ confirmPressed: true }), 1 / 60);
    }
    expect(s6.mode).toBe('victory');
    // Returning from victory brings you straight back to the Homestead where Xiao Jing moves in!
    stepGame(s6, emptyInput({ confirmPressed: true }), 1 / 60);
    expect(s6.isHomestead).toBe(true);
    expect(s6.saveData.xiaoJingRescued).toBe(true);
    expect(s6.player.clues.length).toBe(6);
    expect(s6.level.props.some((prop) => prop.kind === 'soup_pot')).toBe(true);
    expect(s6.dialogueQueue[0].text).toContain('汤好啦');
  });

  it('最终战连续两次败退都还原第一形态、场地补给和召唤物', () => {
    const state = startNewGame(5, false);
    const explorationEnemy = state.enemies.find((e) => e.kind === 'beetle')!;
    state.sealUnlocked = true;
    for (let attempt = 0; attempt < 2; attempt++) {
      state.player.x = 194 * TILE_SIZE;
      state.player.y = 16 * TILE_SIZE - state.player.h;
      stepGame(state, emptyInput(), 1 / 60);
      expect(state.bossTriggered).toBe(true);
      expect(state.checkpoints.find((cp) => cp.id === state.lastCheckpointId)?.tileX).toBe(190);
      const boss = state.enemies.find((enemy) => enemy.kind === 'boss_slime')!;
      expect([boss.phase, boss.hp, boss.maxHp]).toEqual([1, 26, 26]);
      expect(boss.ward).toBe(2);
      crackWard(state, boss, {}, true);
      damageEnemy(state, boss, 99, 1, null, {});
      state.dialogueQueue = [];
      crackWard(state, boss, {}, true);
      damageEnemy(state, boss, 99, 1, null, {});
      state.dialogueQueue = [];
      expect([boss.phase, boss.hp]).toEqual([3, 34]);
      state.enemies.push({
        ...createEnemy(state.nextEntityId++, { kind: 'slime_green', tileX: 220, tileY: 15 }),
        encounterBossId: boss.id,
      });
      expect(state.mushrooms.filter((item) => item.encounterBossId === boss.id)).toHaveLength(5);
      state.player.hasTotem = false;
      state.player.invulnTimer = 0;
      state.player.hp = 1;
      damagePlayer(state, 2, state.player.x + 5, {});
      expect(state.mode).toBe('gameover');
      stepGame(state, emptyInput({ confirmPressed: true }), 1 / 60);
      expect(state.bossTriggered).toBe(false);
      expect(state.enemies).toContain(explorationEnemy);
      expect(state.enemies.some((enemy) => enemy.encounterBossId === boss.id)).toBe(false);
      expect(state.mushrooms.filter((item) => item.encounterBossId === boss.id)).toHaveLength(3);
      expect(state.bossMushroomRespawnTimer).toBe(11);
    }
  });

  it('最终战反复召唤、击败小怪和补充、拾取蘑菇时，实体数量保持稳定', () => {
    const state = startNewGame(5, false);
    const boss = state.enemies.find((enemy) => enemy.kind === 'boss_slime')!;
    const normalEnemy = state.enemies[0];
    const normalMushroom = state.mushrooms[0];
    const redSupply = state.mushrooms.find((item) => item.encounterBossId === boss.id && item.kind === 'red')!;
    normalEnemy.alive = false;
    normalMushroom.collected = true;
    state.bossTriggered = true;
    state.sealUnlocked = true;
    state.checkpoints.at(-1)!.lit = true;
    state.player.invulnTimer = 30;
    state.cat.assistCooldown = 30;
    boss.phase = 2;
    const enemyCount = state.enemies.length;
    const mushroomCountAfterPickup = state.mushrooms.length - 1;

    for (let cycle = 0; cycle < 12; cycle++) {
      if (cycle > 0) state.bossMushroomRespawnTimer = 0;
      Object.assign(state.player, { x: redSupply.x, y: redSupply.y, vy: 0, hp: state.player.maxHp - 1 });
      const floorY = 16 * TILE_SIZE;
      Object.assign(boss, {
        x: 211 * TILE_SIZE,
        y: floorY - boss.h - 1,
        vy: 120,
        state: 'jump',
        onGround: false,
        stateTimer: 1,
        finalAttack: { kind: 'slam', landing: { x: 211 * TILE_SIZE + boss.w / 2, y: floorY } },
      });
      const events = stepFrames(state, 1);
      expect(events.bossSlam).toBe(true);
      expect(events.eatMushroom, `supply cycle ${cycle + 1}`).toBe(true);
      const helper = state.enemies.find((enemy) => enemy.encounterBossId === boss.id)!;
      expect(helper.alive).toBe(true);
      expect(state.enemies).toHaveLength(enemyCount + 1);
      expect(damageEnemy(state, helper, helper.hp, 1, null, {})).toBe(true);
      stepFrames(state, 5);
      expect(state.enemies).toHaveLength(enemyCount);
      expect(state.mushrooms).toHaveLength(mushroomCountAfterPickup);
    }
    expect(state.enemies).toContain(boss);
    expect(state.enemies).toContain(normalEnemy);
    expect(state.mushrooms).toContain(normalMushroom);
    expect(state.mushrooms.filter((item) => item.encounterBossId === boss.id)).toHaveLength(2);
  });

  it('炎蜥锁定冲锋方向，从上方下劈收招中的背甲能暴击并弹起', () => {
    const state = startNewGame(4, false);
    const boss = state.enemies.find((enemy) => enemy.kind === 'boss_lava_lizard')!;
    state.enemies = [boss];
    state.bossTriggered = true;
    boss.stateTimer = 0;
    state.player.x = boss.x - 90;
    state.player.y = 16 * TILE_SIZE - state.player.h;
    expect(stepGame(state, emptyInput(), 1 / 60).lavaWindup).toBe('rush');
    expect(boss.facing).toBe(-1);
    const attack = boss.lavaAttack;
    if (attack?.kind !== 'rush') throw new Error('Expected rush');
    state.player.x = boss.x + 70;
    for (let frame = 0; frame < 130 && boss.state !== 'recover'; frame++) {
      stepGame(state, emptyInput(), 1 / 60);
    }
    expect(boss.state).toBe('recover');
    expect(Math.abs(boss.x + boss.w / 2 - attack.stopX)).toBeLessThan(3);
    state.player.x = boss.x + (boss.w - state.player.w) / 2;
    state.player.y = boss.y - state.player.h - 8;
    state.player.onGround = false;
    const hp = boss.hp;
    const downslash = stepGame(state, emptyInput({ downHeld: true, attackPressed: true }), 1 / 60);
    expect(downslash.lavaBackStrike).toBe(true);
    expect(downslash.pogoBounce).toBe(true);
    expect(hp - boss.hp).toBeGreaterThanOrEqual(8);
    expect(boss.state).toBe('staggered');
  });

  it('史莱姆王的最后一形态会穿过顶层木台，落到已标记的地面', () => {
    const state = startNewGame(5, false);
    const boss: EnemyState = state.enemies.find((enemy) => enemy.kind === 'boss_slime')!;
    state.enemies = [boss];
    state.bossTriggered = true;
    state.sealUnlocked = true;
    state.cat.assistCooldown = 30;
    boss.phase = 3;
    boss.state = 'hover_cast';
    boss.stateTimer = 0;
    boss.x = 211 * TILE_SIZE;
    boss.y = 99;
    state.player.x = 213 * TILE_SIZE;
    state.player.y = 16 * TILE_SIZE - state.player.h;
    boss.finalAttack = { kind: 'stars', center: { x: state.player.x, y: state.player.y } };
    expect(stepGame(state, emptyInput(), 1 / 60).finalWindup).toBe('dive');
    const readBoss = (): EnemyState => boss;
    const attack = readBoss().finalAttack;
    if (attack?.kind !== 'dive') throw new Error('Expected dive');
    expect(attack.landing.y).toBe(16 * TILE_SIZE);
    state.player.x += 104;
    for (let frame = 0; frame < 135 && readBoss().state !== 'recover'; frame++) {
      stepGame(state, emptyInput(), 1 / 60);
    }
    expect(boss.state).toBe('recover');
    expect(boss.y + boss.h).toBe(attack.landing.y);
    expect(Math.abs(boss.x + boss.w / 2 - attack.landing.x)).toBeLessThan(2);
  });

  it('标题页支持直接按 1~6 切换预览任意关卡并启动', () => {
    const tState = createGameState(0, 'title');
    stepGame(tState, emptyInput({ selectLevelIndex: 4 }), 1 / 60);
    expect(tState.selectedTitleLevel).toBe(4);
    stepGame(tState, emptyInput({ confirmPressed: true }), 1 / 60);
    expect(tState.mode).toBe('playing');
    expect(tState.level.biome).toBe('volcano');
  });

  it('标题页从保存的线索续玩，集齐线索但尚未救人时仍回到遗迹', () => {
    const saved = createDefaultSaveData();
    saved.clues = ['straw_hat', 'crystal_notes'];
    saved.coins = 180;
    saved.loadout = ['sword', 'hammer'];
    saved.unlockedWeapons.push('hammer');
    saved.weaponLevels.hammer = 2;
    const title = createTitleState(saved);
    expect(title.selectedTitleLevel).toBe(1);
    stepGame(title, emptyInput({ confirmPressed: true }), 1 / 60);
    expect(title.level.id).toBe('dock');
    expect(title.player.coins).toBe(180);
    expect(title.player.weapons[1]).toBe('hammer');
    expect(title.player.weaponLevels.hammer).toBe(2);

    saved.clues = [...ALL_CLUE_IDS];
    expect(createTitleState(saved).selectedTitleLevel).toBe(5);
    saved.xiaoJingRescued = true;
    expect(createTitleState(saved).selectedTitleLevel).toBe(0);
  });

  it('过关结果保留到玩家点击下一关', () => {
    const state = startNewGame(0, false);
    state.mode = 'stage_clear';
    stepFrames(state, 360);
    expect(state.mode).toBe('stage_clear');
    stepGame(state, emptyInput({ confirmPressed: true }), 1 / 60);
    expect(state.level.id).toBe('dock');
  });

  it('v4.0 星露农舍：可走动交互、铁匠 Lv.1→3 武器质变升级、Jett 喂鱼换装、小井摆摊吐槽与成就系统', () => {
    const home = enterHomestead();
    expect(home.isHomestead).toBe(true);
    expect(home.homesteadStations.length).toBe(7);

    // Give coins & test Blacksmith Lv1 -> Lv2 -> Lv3 Sword Awakening!
    home.saveData.coins = 500;
    home.player.coins = 500;
    const forgeEv = {};
    handleHomesteadButton(home, 'upgrade:sword', forgeEv);
    expect(home.saveData.weaponLevels.sword).toBe(2);
    handleHomesteadButton(home, 'upgrade:sword', forgeEv);
    expect(home.saveData.weaponLevels.sword).toBe(3);
    expect(home.saveData.unlockedAchievements).toContain('weapon_max');

    // Feed Jett & buy/equip pixel costumes + switch ultimate!
    handleHomesteadButton(home, 'feed_jett', {});
    expect(home.cat.affinityLevel).toBeGreaterThanOrEqual(2);
    handleHomesteadButton(home, 'costume:scarf', {});
    handleHomesteadButton(home, 'costume:crown', {});
    expect(home.cat.costume).toBe('crown');
    expect(home.saveData.unlockedAchievements).toContain('jett_fashion');
    handleHomesteadButton(home, 'ultimate:meteor', {});
    expect(home.saveData.equippedUltimate).toBe('meteor');

    // Rescued Xiao Jing stall purchases & scold achievement!
    home.saveData.xiaoJingRescued = true;
    handleHomesteadButton(home, 'buy_totem', {});
    handleHomesteadButton(home, 'buy_bento', {});
    expect(home.saveData.boughtTotem).toBe(true);
    expect(home.saveData.boughtBento).toBe(true);
    handleHomesteadButton(home, 'scold_xiaojing', {});
    handleHomesteadButton(home, 'scold_xiaojing', {});
    handleHomesteadButton(home, 'scold_xiaojing', {});
    expect(home.saveData.unlockedAchievements).toContain('chatterbox_tamer');

    // Jukebox track pin + entering a stage consumes bought Totem/Bento & preserves Lv.3 Awakening Sword!
    handleHomesteadButton(home, 'bgm:homestead', {});
    expect(home.saveData.jukeboxTrack).toBe('homestead');

    const run = startNewGame(0, false, extractProgress(home));
    expect(run.player.hasTotem).toBe(true);
    expect(run.player.pouch.length).toBe(3);
    expect(run.player.speedBuffTimer).toBeGreaterThan(10);
    expect(run.cat.costume).toBe('crown');
    expect(run.player.weaponLevels.sword).toBe(3);

    // Lv.3 Awakening Sword fires blazing crescent shockwave even on Combo Hit 1!
    stepFrames(run, 10);
    stepGame(run, emptyInput({ attackPressed: true }), 1 / 60);
    expect(run.projectiles.some((p) => p.kind === 'shockwave' && p.color === '#ff7b29')).toBe(true);
  });

  it('v4.0 人猫羁绊槽充能与按 [R] 发动合体奥义（狸花风火轮 & 猫爪流星雨）', () => {
    const state = startNewGame(0, false);
    stepFrames(state, 15);
    state.cat.assistCooldown = 30;

    // Hugging Jett charges Bond Energy!
    const beforeBond = state.player.bondEnergy;
    stepGame(state, emptyInput({ interactPressed: true }), 1 / 60);
    expect(state.player.bondEnergy).toBeGreaterThan(beforeBond);

    // Cancel hug, fill Bond to 100%, cast Whirlwind Ultimate!
    state.player.hugTimer = 0;
    state.cat.hugTimer = 0;
    state.player.bondEnergy = 100;
    state.saveData.equippedUltimate = 'whirlwind';
    const target = state.enemies[0];
    target.hp = 30;
    target.x = state.player.x + 18;
    target.y = state.player.y;
    const ultEv = stepFrames(state, 18, (i) => emptyInput({ ultimatePressed: i === 0 }));
    expect(ultEv.ultimateCast).toBe(true);
    expect(state.player.bondEnergy).toBe(0);
    expect(target.hp).toBeLessThan(30);

    // Cast Cat-Paw Meteor Rain Ultimate -> spawns cat_meteor sky projectiles!
    state.player.ultimateActiveTimer = 0;
    state.player.bondEnergy = 100;
    state.saveData.equippedUltimate = 'meteor';
    const metEv = stepFrames(state, 20, (i) => emptyInput({ ultimatePressed: i === 0 }));
    expect(metEv.ultimateCast).toBe(true);
    expect(state.projectiles.some((p) => p.kind === 'cat_meteor')).toBe(true);
  });

  it('v4.5 六大风貌一关一 Boss、电影黑边登场、祝尼魔三选一祝福卡与 Boss 连战擂台', () => {
    // Verify all 6 stages have dedicated distinct Biome Bosses!
    const stageBossKinds = ALL_LEVELS.map((l) => l.stageBossKind);
    expect(stageBossKinds).toEqual([
      'boss_scarecrow',
      'boss_crab',
      'boss_mushroom',
      'rock_golem',
      'boss_lava_lizard',
      'boss_slime',
    ]);

    // Entering Stage 1 Scarecrow arena triggers Boss Cinematic Letterbox Intro!
    const s1 = startNewGame(0, false);
    s1.player.x = (s1.level.bossArenaStartTileX! + 3) * TILE_SIZE;
    s1.player.y = 10 * TILE_SIZE;
    const introEv = stepGame(s1, emptyInput(), 1 / 60);
    expect(introEv.bossIntro).toBe(true);
    expect(s1.bossTriggered).toBe(true);
    expect(s1.bossIntroTimer).toBeGreaterThan(1.0);
    expect(s1.checkpoints.find((cp) => cp.id === s1.lastCheckpointId)?.tileX)
      .toBe(s1.level.bossArenaStartTileX! - 2);

    // Test Roguelike Blessing effect (iron_shell increases maxHp +2; dash_fire spawns flame_trail!)
    s1.blessingChoices = ['iron_shell', 'dash_fire', 'swift_breeze'];
    applyBlessingChoice(s1, 0, {});
    expect(s1.player.maxHp).toBe(12);
    s1.player.blessings.push('dash_fire');
    stepFrames(s1, 10, (i) => emptyInput({ dashPressed: i === 0, right: true }));
    expect(s1.projectiles.some((p) => p.kind === 'flame_trail')).toBe(true);

    // Boss Rush Colosseum: progresses through all 6 bosses & records speedrun + no-hit crown!
    const rush = startBossRush();
    expect(rush.isBossRush).toBe(true);
    expect(rush.bossRushWave).toBe(0);
    expect(rush.enemies[0].kind).toBe(BOSS_RUSH_WAVES[0].kind);
    // Clear Wave 1 Scarecrow -> advance past 0.12s kill hit-stop -> auto-opens Blessing draft & spawns Wave 2 Pirate Crab!
    rush.enemies[0].state = 'recover';
    damageEnemy(rush, rush.enemies[0], 99, 1, null, {});
    stepFrames(rush, 10);
    expect(rush.bossRushWave).toBe(1);
    expect(rush.enemies[0].kind).toBe('boss_crab');
    expect(rush.blessingChoices.length).toBe(3);

    for (let wave = 1; wave < BOSS_RUSH_WAVES.length; wave++) {
      applyBlessingChoice(rush, 0, {});
      const boss = rush.enemies.find((enemy) => enemy.kind === BOSS_RUSH_WAVES[wave].kind)!;
      boss.state = 'staggered';
      crackWard(rush, boss, {}, true);
      damageEnemy(rush, boss, 120, 1, null, {});
      if (boss.kind === 'boss_slime') {
        crackWard(rush, boss, {}, true);
        damageEnemy(rush, boss, 120, 1, null, {});
        crackWard(rush, boss, {}, true);
        damageEnemy(rush, boss, 120, 1, null, {});
      }
      stepFrames(rush, 12);
    }
    expect(rush.mode).toBe('victory');
    expect(rush.saveData.stats.bossRushBestTime).not.toBeNull();
    expect(rush.saveData.xiaoJingRescued).toBe(false);
    expect(rush.dialogueQueue).toHaveLength(0);
  });
});
