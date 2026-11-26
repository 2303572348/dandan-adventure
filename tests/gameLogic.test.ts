import { describe, expect, it } from 'vitest';
import { applyBlessingChoice } from '../src/game/blessings';
import { BOSS_RUSH_WAVES } from '../src/game/bossRush';
import { damageEnemy, getActiveWeapon } from '../src/game/combat';
import {
  createGameState,
  enterHomestead,
  extractProgress,
  startBossRush,
  startCustomLevel,
  startNewGame,
  stepGame,
} from '../src/game/gameEngine';
import { handleHomesteadButton } from '../src/game/homestead';
import {
  createEditorState,
  decodeLevelShareCode,
  encodeLevelShareCode,
  paintAtTile,
} from '../src/game/levelEditor';
import { ALL_LEVELS } from '../src/game/levels';
import { ALL_CLUE_IDS } from '../src/game/story';
import { InputSnapshot, TILE_SIZE, TileType } from '../src/game/types';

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
  let combined: Record<string, boolean> = {};
  for (let i = 0; i < frames; i++) {
    const events = stepGame(state, inputFactory(i), 1 / 60);
    combined = { ...combined, ...events };
  }
  return combined;
}

describe('《蛋蛋闯关记》v5.0 终极完全版全面测试', () => {
  it('具备 6 大加长独立关卡（每关 2 篝火 + 1 线索），并支持跨关自由选关保留进度', () => {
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
      expect(lvl.checkpoints.length).toBe(2);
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

  it('第六关六星封印石碑需集齐全部 6 条线索解封，三形态 Boss 战后触发小井唠叨名场面结局', () => {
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
    damageEnemy(s6, boss, 40, 1, null, {});
    expect(boss.phase).toBe(2);
    s6.dialogueQueue = [];
    damageEnemy(s6, boss, 40, 1, null, {});
    expect(boss.phase).toBe(3);
    s6.dialogueQueue = [];
    damageEnemy(s6, boss, 50, 1, null, {});
    expect(boss.alive).toBe(false);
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
  });

  it('标题页支持直接按 1~6 切换预览任意关卡并启动', () => {
    const tState = createGameState(0, 'title');
    stepGame(tState, emptyInput({ selectLevelIndex: 4 }), 1 / 60);
    expect(tState.selectedTitleLevel).toBe(4);
    stepGame(tState, emptyInput({ confirmPressed: true }), 1 / 60);
    expect(tState.mode).toBe('playing');
    expect(tState.level.biome).toBe('volcano');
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
    const introEv = stepGame(s1, emptyInput(), 1 / 60);
    expect(introEv.bossIntro).toBe(true);
    expect(s1.bossTriggered).toBe(true);
    expect(s1.bossIntroTimer).toBeGreaterThan(1.0);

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
    damageEnemy(rush, rush.enemies[0], 99, 1, null, {});
    stepFrames(rush, 10);
    expect(rush.bossRushWave).toBe(1);
    expect(rush.enemies[0].kind).toBe('boss_crab');
    expect(rush.blessingChoices.length).toBe(3);
  });

  it('v5.0 创意工坊像素关卡编辑器：画笔绘制、管道配对、分享码无损编解码与一键试玩', () => {
    const ed = createEditorState();
    ed.brush = 'brick';
    paintAtTile(ed, 10, 12);
    expect(ed.data.tiles[12][10]).toBe(TileType.Brick);

    // Place a paired Mario warp pipe
    ed.brush = 'pipe';
    const prevPipes = ed.data.pipes.length;
    paintAtTile(ed, 15, 15);
    expect(ed.pendingPipeStart).not.toBeNull();
    paintAtTile(ed, 20, 8);
    expect(ed.pendingPipeStart).toBeNull();
    expect(ed.data.pipes.length).toBe(prevPipes + 1);

    // Lossless share-code roundtrip!
    const code = encodeLevelShareCode(ed.data);
    expect(code.startsWith('DDLV5:')).toBe(true);
    const decoded = decodeLevelShareCode(code);
    expect(decoded).not.toBeNull();
    expect(decoded!.tiles[12][10]).toBe(TileType.Brick);
    expect(decoded!.pipes.length).toBe(ed.data.pipes.length);

    // One-click playtest compiles into playable GameState!
    const testRun = startCustomLevel(decoded!);
    expect(testRun.isCustomLevelTest).toBe(true);
    expect(testRun.mode).toBe('playing');
    expect(testRun.tiles[12][10]).toBe(TileType.Brick);
    expect(testRun.pipes.length).toBeGreaterThanOrEqual(2);
  });
});
