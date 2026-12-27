import { applyBlessingChoice, hasBlessing } from './blessings';
import { BOSS_RUSH_WAVES, buildBossRushLevel, spawnBossRushWave, updateBossRush } from './bossRush';
import { createCatState, triggerHugJett, updateCatCompanion, tryJettJump, tryTeamStrike } from './catCompanion';
import {
  damagePlayer,
  getActiveWeapon,
  isBossKind,
  resolveCombat,
  selectWeaponSlot,
  toggleWeaponSlot,
  triggerBondUltimate,
  triggerPlayerAttack,
  triggerPumpkinExplosion,
  updateBondUltimate,
} from './combat';
import { createEnemy, getBossArenaBounds, updateEnemies } from './enemies';
import {
  buildHomesteadLevel,
  findNearbyHomesteadStation,
  HOMESTEAD_STATIONS,
  updateHomesteadAmbient,
  XIAO_JING_CHATTER_LINES,
} from './homestead';
import { ALL_LEVELS, getAdventureCheckpoint, getAdventureResumeIndex, getLevelDefinition } from './levels';
import {
  canRescueXiaoJing,
  equipFromPedestal,
  findNearbyMailbox,
  isStageClueLocked,
  tryEnterWarpPipe,
  updateBreakables,
  updateMovingPlatforms,
  updateSpikePipes,
  updateSwitches,
  updateUpdrafts,
  updateWeaponPedestals,
} from './mechanics';
import {
  openTreasureChest,
  tryEatFromPouch,
  updateChestsAndTotems,
  updateMushrooms,
} from './mushroomSystem';
import { dropThroughPlatform, isSolidTile, moveAndCollide, rectsOverlap } from './physics';
import { updateWindChimes } from './windChimes';
import { buildTrialLevel } from './trialCourses';
import { checkTrialGate, makeTrial, recordPosition, rescueRunner } from './timeTrial';
import { raiseScarf } from './guardians';
import {
  createDefaultSaveData,
  createPracticeSave,
  evaluateAchievements,
  getJettAffinityLevel,
  loadSaveData,
  persistSaveData,
  syncStateToSave,
} from './saveSystem';
import {
  ALL_CLUE_IDS,
  CLUE_DIALOGUE,
  FARM_LETTER,
  getSealMissingDialogue,
  HOME_LETTER,
  HOMECOMING_DIALOGUE,
  LEVEL_INTRO_DIALOGUE,
  SEAL_UNLOCK_DIALOGUE,
  VICTORY_REUNION_DIALOGUE,
} from './story';
import {
  AdventureCheckpoint,
  ATTACK_BUFFER_TIME,
  BOSS_INTRO_DURATION,
  CheckpointCampfire,
  COYOTE_TIME,
  DASH_BUFFER_TIME,
  DASH_COOLDOWN,
  DASH_DURATION,
  DASH_SPEED,
  FloatingText,
  GameAudioEvents,
  GameMode,
  GameState,
  InputSnapshot,
  JUMP_BUFFER_TIME,
  JUMP_VELOCITY,
  LevelDefinition,
  MushroomItem,
  MushroomKind,
  MushroomSpawn,
  Particle,
  PersistentProgress,
  PLAYER_ACCEL,
  PLAYER_AIR_ACCEL,
  PLAYER_FRICTION,
  PLAYER_SPEED,
  PlayerState,
  SaveData,
  TILE_SIZE,
  TileType,
  WORLD_VIEW_H,
  WORLD_VIEW_W,
} from './types';

const CHECKPOINT_SPAWN_Y_OFFSET = -4;

export function extractProgress(state: GameState, flush = true): PersistentProgress {
  if (state.trial) return state.trial.returnProgress;
  if (state.practice) return state.practice.returnProgress;
  if (flush) syncStateToSave(state);
  return {
    clues: [...state.player.clues],
    unlockedWeapons: [...state.player.unlockedWeapons],
    weaponLevels: { ...state.player.weaponLevels },
    weapons: [state.player.weapons[0], state.player.weapons[1]],
    activeSlot: state.player.activeSlot,
    hasTotem: state.player.hasTotem,
    pouch: [...state.player.pouch],
    blessings: [...(state.adventureBlessings ?? state.player.blessings)],
    coins: state.player.coins,
    score: state.player.score,
    defeatedCount: state.player.defeatedCount,
    saveData: state.saveData,
  };
}

function createPlayerAtSpawn(
  x: number,
  y: number,
  save: SaveData,
  carry?: PersistentProgress,
  applyShopSupplies = false
): PlayerState {
  const blessings = carry?.blessings ? [...carry.blessings] : [];
  const maxHp = 10 + (blessings.includes('iron_shell') ? 2 : 0);

  let hasTotem = carry ? carry.hasTotem : false;
  let pouch: MushroomKind[] = carry ? [...carry.pouch] : [];
  let speedBuff = 0;
  let atkBuff = 0;

  if (applyShopSupplies) {
    if (save.boughtTotem) {
      hasTotem = true;
      save.boughtTotem = false;
    }
    if (save.boughtBento) {
      pouch = ['red', 'red', 'red'];
      speedBuff = 15;
      atkBuff = 15;
      save.boughtBento = false;
    }
    persistSaveData(save);
  }

  return {
    x,
    y,
    w: 14,
    h: 18,
    vx: 0,
    vy: 0,
    facing: 1,
    onGround: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    hp: maxHp,
    maxHp,
    invulnTimer: 0,
    hurtTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    bufferedDash: null,
    canAirDash: true,
    canJettJump: true,
    liftTimer: 0,
    dodgeAvailable: false,
    counterTimer: 0,
    counterTargetId: null,
    guardTimer: 0,
    guardCooldown: 0,
    bufferedGuard: false,
    guardedCounter: false,
    dashAfterimages: [],
    attackTimer: 0,
    attackCooldown: 0,
    bufferedAttack: null,
    attackSwingId: 0,
    meleeComboStep: 1,
    meleeComboWindow: 0,
    isDownSlash: false,
    pogoBouncedSwingId: -1,
    eatTimer: 0,
    hugTimer: 0,
    idleTime: 0,
    animTime: 0,
    lastSafeX: x,
    lastSafeY: y,
    weapons: carry
      ? [carry.weapons[0], carry.weapons[1]]
      : [save.loadout[0], save.loadout[1]],
    activeSlot: carry ? carry.activeSlot : save.activeSlot,
    unlockedWeapons: carry ? [...carry.unlockedWeapons] : [...save.unlockedWeapons],
    weaponLevels: carry ? { ...carry.weaponLevels } : { ...save.weaponLevels },
    bondEnergy: 0,
    hugBondCooldown: 0,
    ultimateActiveTimer: 0,
    ultimateCutinTimer: 0,
    ultimateTickTimer: 0,
    ultimateKind: save.equippedUltimate,
    pouch,
    blessings,
    vampHealCooldown: 0,
    pipeWarpTimer: 0,
    pipeWarpPhase: 'none',
    pipeWarpTarget: null,
    pipeWarpOrigin: null,
    speedBuffTimer: speedBuff,
    attackSpeedBuffTimer: atkBuff,
    hasTotem,
    clues: carry ? [...carry.clues] : [...save.clues],
    comboCount: 0,
    comboDecayTimer: 0,
    bestCombo: 0,
    coins: carry ? carry.coins : save.coins,
    score: carry ? carry.score : 0,
    defeatedCount: carry ? carry.defeatedCount : 0,
  };
}

function createMushroomItem(
  spawn: MushroomSpawn,
  id: number,
  bobPhase = 0,
  encounterBossId?: number,
): MushroomItem {
  return {
    id,
    kind: spawn.kind,
    x: spawn.tileX * TILE_SIZE + 1,
    y: (spawn.tileY + 1) * TILE_SIZE - 14,
    w: 14,
    h: 14,
    bobPhase,
    collected: false,
    encounterBossId,
  };
}

function buildStateFromLevel(
  level: LevelDefinition,
  mode: GameMode,
  save: SaveData,
  carry?: PersistentProgress,
  opts?: {
    playIntroDialogue?: boolean;
    isHomestead?: boolean;
    isBossRush?: boolean;
    applyShopSupplies?: boolean;
    checkpoint?: AdventureCheckpoint;
  }
): GameState {
  const checkpoint = opts?.checkpoint;
  const tiles: TileType[][] = level.tiles.map((row) => [...row]);
  const player = createPlayerAtSpawn(
    (checkpoint?.tileX ?? level.spawnTile.x) * TILE_SIZE,
    (checkpoint?.tileY ?? level.spawnTile.y) * TILE_SIZE + (checkpoint ? CHECKPOINT_SPAWN_Y_OFFSET : 0),
    save,
    carry,
    opts?.applyShopSupplies ?? false
  );
  // Dialogue freezes physics. Stand on the actual floor from the first frame,
  // while leaving a saved campfire's precise respawn coordinates intact.
  if (!checkpoint) {
    const floor = tiles.findIndex((row, y) => y >= level.spawnTile.y && isSolidTile(row[level.spawnTile.x]));
    if (floor >= 0) {
      player.y = player.lastSafeY = floor * TILE_SIZE - player.h;
      player.onGround = true;
    }
  }
  const cat = createCatState(
    player,
    save.equippedCostume,
    getJettAffinityLevel(save.jettAffinityXp)
  );

  let nextEntityId = 1;
  const enemies = level.enemies.map((sp) => createEnemy(nextEntityId++, sp));
  const finalBoss = level.stageBossKind === 'boss_slime' ? enemies.find((enemy) => enemy.kind === 'boss_slime') : undefined;
  const mushrooms = level.mushrooms.map((m, idx) => createMushroomItem(
    m, nextEntityId++, idx * 0.9,
    m.tileX >= (level.bossArenaStartTileX ?? Infinity) ? finalBoss?.id : undefined,
  ));

  const chests = level.chests.map((c) => ({
    id: nextEntityId++,
    x: c.tileX * TILE_SIZE,
    y: (c.tileY + 1) * TILE_SIZE - 16,
    w: 16,
    h: 16,
    opened: false,
    openAnim: 0,
    reward: c.reward,
    weaponReward: c.weaponReward,
  }));

  const weaponPedestals = level.weaponPedestals.map((wp, idx) => ({
    id: nextEntityId++,
    weapon: wp.weapon,
    x: wp.tileX * TILE_SIZE,
    y: (wp.tileY + 1) * TILE_SIZE - 16,
    w: 16,
    h: 16,
    bobPhase: idx * 1.1,
    pickedUp: false,
  }));

  const cluesOnMap = level.clues
    .filter((c) => !level.hasBoss || !player.clues.includes(c.clueId))
    .map((c, idx) => ({
      id: nextEntityId++,
      clueId: c.clueId,
      name: c.name,
      x: c.tileX * TILE_SIZE,
      y: (c.tileY + 1) * TILE_SIZE - 15,
      w: 16,
      h: 15,
      bobPhase: idx * 1.1,
      collected: false,
    }));

  const pipes = level.pipes.map((p) => ({ ...p }));
  const spikePipes = level.spikePipes.map((sp) => ({
    id: nextEntityId++,
    x: sp.tileX * TILE_SIZE,
    y: sp.topTileY * TILE_SIZE,
    w: 22,
    h: sp.heightTiles * TILE_SIZE,
    cycleOffset: sp.cycleOffset,
    extended: false,
    warning: false,
  }));

  const updrafts = level.updrafts.map((u) => ({
    x: u.tileX * TILE_SIZE,
    y: u.topTileY * TILE_SIZE,
    w: u.widthTiles * TILE_SIZE,
    h: u.heightTiles * TILE_SIZE,
    strength: 1220,
    style: u.style,
  }));

  const movingPlatforms = level.movingPlatforms.map((mp) => ({
    id: nextEntityId++,
    x: mp.startTileX * TILE_SIZE,
    y: mp.startTileY * TILE_SIZE,
    w: mp.widthTiles * TILE_SIZE,
    h: 8,
    startX: mp.startTileX * TILE_SIZE,
    startY: mp.startTileY * TILE_SIZE,
    endX: mp.endTileX * TILE_SIZE,
    endY: mp.endTileY * TILE_SIZE,
    speed: mp.speed,
    phase: 0,
    prevX: mp.startTileX * TILE_SIZE,
    prevY: mp.startTileY * TILE_SIZE,
    style: mp.style,
  }));

  const switches = level.switches.map((sw) => ({
    id: nextEntityId++,
    x: sw.tileX * TILE_SIZE,
    y: (sw.tileY + 1) * TILE_SIZE - 6,
    w: 18,
    h: 6,
    pressed: false,
    bridgeTiles: sw.bridgeTiles,
    label: sw.label,
  }));

  const breakables = level.breakables.map((b) => ({
    id: nextEntityId++,
    kind: b.kind,
    x: b.tileX * TILE_SIZE,
    y: (b.tileY + 1) * TILE_SIZE - 15,
    w: 15,
    h: 15,
    hp: 1,
    broken: false,
    drop: b.drop,
  }));

  const checkpoints = level.checkpoints.map((cp) => ({
    id: nextEntityId++,
    tileX: cp.x,
    tileY: cp.y,
    lit: Boolean(opts?.isHomestead) || (cp.x === checkpoint?.tileX && cp.y === checkpoint?.tileY),
  }));

  const tutorials = (level.tutorials ?? []).map((t) => ({ ...t, triggered: false }));

  const introLines =
    mode === 'playing' &&
    opts?.playIntroDialogue &&
    !opts?.isHomestead &&
    !opts?.isBossRush
      ? [...(LEVEL_INTRO_DIALOGUE[level.index] ?? [])]
      : [];

  const initialCamY = Math.max(
    0,
    Math.min(level.heightTiles * TILE_SIZE - WORLD_VIEW_H, player.y - WORLD_VIEW_H * 0.62)
  );

  const isHomestead = Boolean(opts?.isHomestead);

  const state: GameState = {
    mode,
    isHomestead,
    isBossRush: Boolean(opts?.isBossRush),
    adventureBlessings: null,
    practice: null,
    trial: null,
    bossRushWave: 0,
    bossRushTimer: 0,
    bossRushTookDamage: false,
    homesteadModal: null,
    homesteadStations: isHomestead ? HOMESTEAD_STATIONS : [],
    blessingChoices: [],
    bossIntroTimer: 0,
    bossIntroTitle: '',
    bossIntroSubtitle: '',
    saveData: save,
    achievementToasts: [],
    xiaoJingChatterTimer: 2.0,
    xiaoJingChatterText: save.xiaoJingRescued ? XIAO_JING_CHATTER_LINES[0] : '',
    levelIndex: Math.max(0, level.index),
    selectedTitleLevel: Math.max(0, Math.min(ALL_LEVELS.length - 1, level.index)),
    level,
    tiles,
    player,
    cat,
    enemies,
    projectiles: [],
    mushrooms,
    totems: [],
    chests,
    weaponPedestals,
    cluesOnMap,
    pipes,
    spikePipes,
    spikePipeTime: 0,
    updrafts,
    movingPlatforms,
    switches,
    breakables,
    checkpoints,
    lastCheckpointId: checkpoints.find((cp) => cp.lit && !isHomestead)?.id ?? null,
    checkpointHealTimer: 0,
    tutorials,
    particles: [],
    floatingTexts: [],
    slashes: [],
    cameraX: 0,
    cameraY: initialCamY,
    shakeTimer: 0,
    shakeIntensity: 0,
    hitStopTimer: 0,
    warpFlashTimer: 0,
    elapsedTime: 0,
    stageBannerTimer: mode === 'playing' && !opts?.isBossRush ? 2.2 : 0,
    stageClearTimer: 0,
    sealUnlocked: !level.hasBoss || Boolean(opts?.isBossRush) ||
      (checkpoint !== undefined && level.sealPedestalTileX !== undefined &&
        checkpoint.tileX > level.sealPedestalTileX),
    bossTriggered: false,
    bossMushroomRespawnTimer: 11,
    xiaoJingRescueReady: false,
    xiaoJingPos: level.xiaoJingTile
      ? {
          x: level.xiaoJingTile.x * TILE_SIZE,
          y: (level.xiaoJingTile.y + 1) * TILE_SIZE - 22,
        }
      : isHomestead && save.xiaoJingRescued
        ? { x: 30.2 * TILE_SIZE, y: 16 * TILE_SIZE - 22 }
        : null,
    xiaoJingFreed: isHomestead && save.xiaoJingRescued,
    totemOverlayTimer: 0,
    journalOpen: false,
    dialogueQueue: introLines,
    dialogueCharCount: 0,
    dialoguePostAction: 'none',
    nextEntityId,
  };
  if (checkpoint) updateCamera(state, Infinity);
  return state;
}

export function createGameState(
  levelIndex = 0,
  mode: GameMode = 'title',
  carry?: PersistentProgress,
  playIntroDialogue = true
): GameState {
  const save = carry?.saveData ?? loadSaveData();
  if (mode === 'playing') delete save.campfireCheckpoint;
  const level = getLevelDefinition(levelIndex);
  return buildStateFromLevel(level, mode, save, carry, {
    playIntroDialogue,
    applyShopSupplies: mode === 'playing',
  });
}

export function createTitleState(save = loadSaveData(), carry?: PersistentProgress): GameState {
  const levelIndex = getAdventureCheckpoint(save)?.levelIndex ??
    getAdventureResumeIndex(save.clues, save.xiaoJingRescued) ?? 0;
  return buildStateFromLevel(getLevelDefinition(levelIndex), 'title', save, carry, {
    playIntroDialogue: false,
  });
}

export function startSelectedTitleLevel(state: GameState): GameState {
  const carry = extractProgress(state);
  const { saveData: save } = state;
  const checkpoint = getAdventureCheckpoint(save);
  if (checkpoint?.levelIndex !== state.selectedTitleLevel) {
    return startNewGame(state.selectedTitleLevel, true, carry);
  }
  return buildStateFromLevel(getLevelDefinition(checkpoint.levelIndex), 'playing', save, carry, {
    checkpoint,
    applyShopSupplies: true,
  });
}

export function enterHomestead(carry?: PersistentProgress): GameState {
  const save = carry?.saveData ?? loadSaveData();
  const level = buildHomesteadLevel();
  if (save.xiaoJingRescued) {
    level.props.push({ kind: 'soup_pot', x: 33.5 * TILE_SIZE, y: 16 * TILE_SIZE, layer: 'back' });
  }
  return buildStateFromLevel(level, 'playing', save, carry, {
    playIntroDialogue: false,
    isHomestead: true,
  });
}

export function returnToHomestead(state: GameState): GameState {
  const home = enterHomestead(extractProgress(state));
  if (state.mode === 'victory' && !state.isBossRush && state.xiaoJingFreed && home.xiaoJingPos) {
    home.player.x = home.xiaoJingPos.x - 42;
    home.player.y = 16 * TILE_SIZE - home.player.h;
    home.cat.x = home.xiaoJingPos.x + 23;
    home.cat.y = 16 * TILE_SIZE - home.cat.h;
    home.cat.facing = -1;
    home.cat.idleAction = 'loaf';
    home.cameraX = home.player.x - WORLD_VIEW_W * 0.43;
    home.stageBannerTimer = 0;
    home.dialogueQueue.push(...HOMECOMING_DIALOGUE);
  }
  return home;
}

export function startBossRush(
  carry?: PersistentProgress,
  audio: GameAudioEvents = {}
): GameState {
  const save = carry?.saveData ?? loadSaveData();
  // The arena has its own spawn. Leave the adventure's return point intact.
  const level = buildBossRushLevel();
  const state = buildStateFromLevel(level, 'playing', save, carry && { ...carry, blessings: [] }, {
    playIntroDialogue: false,
    isBossRush: true,
    applyShopSupplies: true,
  });
  state.adventureBlessings = [...(carry?.blessings ?? [])];
  spawnBossRushWave(state, 0, audio);
  return state;
}

export function startBossPractice(
  wave: number, carry: PersistentProgress, audio: GameAudioEvents = {},
): GameState {
  if (!BOSS_RUSH_WAVES[wave]) throw new RangeError('未知守护者');
  const level = buildBossRushLevel();
  level.biome = ALL_LEVELS[wave].biome;
  level.shortName = '守护者练习';
  const copy = createPracticeSave(carry.saveData ?? loadSaveData());
  const state = buildStateFromLevel(level, 'playing', copy, {
    ...carry, saveData: copy, hasTotem: false, pouch: ['red', 'red'],
    score: 0, defeatedCount: 0, blessings: [],
  }, { isBossRush: true, playIntroDialogue: false });
  state.practice = { wave, returnProgress: carry };
  state.player.bondEnergy = 50;
  spawnBossRushWave(state, wave, audio);
  return state;
}

export function startNewGame(
  levelIndex = 0,
  playIntro = true,
  carry?: PersistentProgress
): GameState {
  return createGameState(levelIndex, 'playing', carry, playIntro);
}

export function startTimeTrial(course: number, carry: PersistentProgress): GameState {
  const level = buildTrialLevel(course);
  const save = createPracticeSave(createDefaultSaveData());
  save.equippedCostume = carry.saveData?.equippedCostume ?? 'none';
  const s = buildStateFromLevel(level, 'playing', save);
  s.stageBannerTimer = 0;
  s.trial = makeTrial(course, carry);
  recordPosition(s.trial, s.player);
  return s;
}

export function advanceToNextLevel(prev: GameState): GameState {
  const nextIndex = prev.levelIndex + 1;
  if (nextIndex >= ALL_LEVELS.length) {
    return { ...prev, mode: 'victory' };
  }
  return startNewGame(nextIndex, true, extractProgress(prev));
}

export function respawnAtCheckpoint(state: GameState): void {
  const cp =
    state.checkpoints.find((c) => c.lit && c.id === state.lastCheckpointId) ??
    state.checkpoints.find((c) => c.lit);
  if (!cp) return;

  const cpX = cp.tileX * TILE_SIZE;
  const cpY = cp.tileY * TILE_SIZE + CHECKPOINT_SPAWN_Y_OFFSET;

  state.mode = 'playing';
  const { player, cat } = state;
  Object.assign(player, {
    x: cpX, y: cpY, vx: 0, vy: 0, onGround: false, coyoteTimer: 0, canAirDash: true,
    hp: player.maxHp, invulnTimer: 1.6, hurtTimer: 0, lastSafeX: cpX, lastSafeY: cpY,
    attackTimer: 0, attackCooldown: 0, meleeComboWindow: 0, meleeComboStep: 1, isDownSlash: false,
    hugTimer: 0, eatTimer: 0, idleTime: 0, dashTimer: 0, dashCooldown: 0,
    canJettJump: true, liftTimer: 0, dodgeAvailable: false, counterTimer: 0, counterTargetId: null,
    guardTimer: 0, guardCooldown: 0, bufferedGuard: false, guardedCounter: false,
    pipeWarpTimer: 0, pipeWarpPhase: 'none', pipeWarpTarget: null, pipeWarpOrigin: null,
  } satisfies Partial<PlayerState>);
  clearActionBuffers(player);
  player.dashAfterimages.length = 0;
  Object.assign(cat, {
    x: Math.max(4, cpX - 24), y: cpY, vx: 0, vy: 0, onGround: false,
    mood: 'calm', moodTimer: 0, idleAction: 'none', hugTimer: 0,
    pounceTimer: 0, lockedEnemyId: null, teamMove: null,
  } satisfies Partial<GameState['cat']>);
  cat.afterimages.length = 0;

  state.lastCheckpointId = cp.id;
  state.checkpointHealTimer = 0;
  state.hitStopTimer = 0;
  state.shakeTimer = 0;
  state.warpFlashTimer = 0;
  state.projectiles = [];
  state.slashes = [];
  state.floatingTexts.push({
    x: cpX + 8,
    y: cpY - 12,
    vy: -24,
    text: '✦ 从篝火复活点重生! ✦',
    color: '#ffcf70',
    size: 16,
    life: 1.1,
    maxLife: 1.1,
  });

  if (state.bossTriggered) {
    const boss = state.enemies.find((e) => e.kind === state.level.stageBossKind);
    const spawn = state.level.enemies.find((enemy) => enemy.kind === state.level.stageBossKind);
    if (boss && spawn) {
      const replacement = createEnemy(boss.id, spawn);
      state.enemies = state.enemies.filter((enemy) => enemy.encounterBossId !== boss.id)
        .map((enemy) => enemy.id === boss.id ? replacement : enemy);
      if (boss.kind === 'boss_slime') {
        const arenaStart = state.level.bossArenaStartTileX ?? Infinity;
        state.mushrooms = state.mushrooms.filter((item) => item.encounterBossId !== boss.id);
        for (const mushroom of state.level.mushrooms) {
          if (mushroom.tileX >= arenaStart) {
            state.mushrooms.push(createMushroomItem(mushroom, state.nextEntityId++, 0, boss.id));
          }
        }
        state.bossMushroomRespawnTimer = 11;
        state.player.speedBuffTimer = 0;
        state.player.attackSpeedBuffTimer = 0;
      }
    }
    state.bossTriggered = false;
    state.bossIntroTimer = 0;
  }
  updateCamera(state, Infinity);
}

function updateCheckpoints(state: GameState, dt: number, audio: GameAudioEvents): void {
  const { player } = state;
  const arenaStart = state.level.bossArenaStartTileX;
  let activeCheckpoint: CheckpointCampfire | undefined;
  let restingNearLit = false;

  for (const cp of state.checkpoints) {
    const cpX = cp.tileX * TILE_SIZE + 8;
    const cpY = (cp.tileY + 1) * TILE_SIZE - 10;
    const dist = Math.hypot(player.x + player.w * 0.5 - cpX, player.y + player.h * 0.5 - cpY);
    // Entering the arena also lights a campfire just outside it, even from a jump.
    const atBossEntrance = state.bossTriggered && arenaStart !== undefined &&
      cp.tileX < arenaStart && arenaStart - cp.tileX <= 3;

    if (!cp.lit && (dist < 34 || atBossEntrance)) {
      cp.lit = true;
      activeCheckpoint = cp;
      audio.checkpointLit = true;
      player.hp = atBossEntrance && state.level.stageBossKind === 'boss_slime'
        ? player.maxHp : Math.min(player.maxHp, player.hp + 2);
      state.floatingTexts.push({
        x: cpX,
        y: cpY - 16,
        vy: -24,
        text: '✦ 篝火已点燃 · 复活点记录! ✦',
        color: '#ffd166',
        size: 16,
        life: 1.4,
        maxLife: 1.4,
      });
      for (let i = 0; i < 16; i++) {
        state.particles.push({
          x: cpX + (Math.random() - 0.5) * 10,
          y: cpY,
          vx: (Math.random() - 0.5) * 55,
          vy: -40 - Math.random() * 65,
          size: i % 2 === 0 ? 3 : 2,
          color: i % 3 === 0 ? '#fff5b8' : i % 2 === 0 ? '#ffb703' : '#f25c2a',
          life: 0.55 + Math.random() * 0.35,
          maxLife: 0.9,
          gravity: 40,
          glow: true,
        });
      }
    } else if (cp.lit && dist < 54) {
      activeCheckpoint = cp;
      if (!state.bossTriggered && player.idleTime >= 1.8 && player.hp < player.maxHp) {
        restingNearLit = true;
      }
    }
  }

  if (activeCheckpoint && activeCheckpoint.id !== state.lastCheckpointId) {
    state.lastCheckpointId = activeCheckpoint.id;
    if (!state.isHomestead && !state.isBossRush) {
      state.saveData.campfireCheckpoint = {
        levelIndex: state.levelIndex,
        tileX: activeCheckpoint.tileX,
        tileY: activeCheckpoint.tileY,
      };
      syncStateToSave(state);
    }
  }

  if (restingNearLit) {
    state.checkpointHealTimer += dt;
    if (state.checkpointHealTimer >= 1.1) {
      state.checkpointHealTimer = 0;
      player.hp = Math.min(player.maxHp, player.hp + 1);
      audio.campfireHeal = true;
      state.floatingTexts.push({
        x: player.x + player.w * 0.5,
        y: player.y - 8,
        vy: -24,
        text: '暖火回血 +1',
        color: '#9cf587',
        size: 15,
        life: 0.75,
        maxLife: 0.75,
      });
    }
  } else {
    state.checkpointHealTimer = 0;
  }
}

function updateClues(state: GameState, dt: number, audio: GameAudioEvents): void {
  if (isStageClueLocked(state)) return;

  const { player } = state;
  for (const clue of state.cluesOnMap) {
    if (clue.collected) continue;
    clue.bobPhase += dt * 3.8;
    if (!rectsOverlap(player, clue)) continue;

    clue.collected = true;
    const stageCleared = !state.level.hasBoss;
    const hadCheckpoint = stageCleared && state.saveData.campfireCheckpoint !== undefined;
    if (stageCleared) delete state.saveData.campfireCheckpoint;

    if (!player.clues.includes(clue.clueId)) {
      player.clues.push(clue.clueId);
      const bonusCoins = hasBlessing(state, 'gold_magnet') ? 50 : 25;
      player.coins += bonusCoins;
      state.saveData.stats.stagesCleared += 1;
      evaluateAchievements(state, audio);
    } else if (hadCheckpoint) {
      persistSaveData(state.saveData);
    }
    player.score += 250;
    audio.clueFound = true;
    if (clue.clueId === 'shell_whistle') audio.shellWhistle = true;
    state.cat.mood = 'love';
    state.cat.moodTimer = 2.0;

    for (let i = 0; i < 18; i++) {
      const a = (Math.PI * 2 * i) / 18;
      state.particles.push({
        x: clue.x + 8,
        y: clue.y + 8,
        vx: Math.cos(a) * (40 + Math.random() * 60),
        vy: Math.sin(a) * (40 + Math.random() * 60) - 20,
        size: 2,
        color: i % 2 === 0 ? '#ffe873' : '#fffbe0',
        life: 0.65,
        maxLife: 0.65,
        gravity: 60,
        glow: true,
      });
    }

    state.dialogueQueue.push(...CLUE_DIALOGUE[clue.clueId]);
    state.dialogueCharCount = 0;
    if (stageCleared) {
      state.dialoguePostAction = 'stage_clear';
    }
  }
}

function handleInteractKey(state: GameState, audio: GameAudioEvents): void {
  const { player, level } = state;

  if (findNearbyMailbox(state)) {
    state.dialogueQueue.push(state.isHomestead && state.saveData.xiaoJingRescued ? HOME_LETTER : FARM_LETTER);
    state.dialogueCharCount = 0;
    audio.switchClick = true;
    return;
  }

  if (state.isHomestead) {
    const station = findNearbyHomesteadStation(state);
    if (station) {
      state.homesteadModal = station.kind;
      audio.switchWeapon = true;
      return;
    }
    triggerHugJett(state, audio);
    return;
  }

  if (canRescueXiaoJing(state)) {
    state.xiaoJingRescueReady = false;
    state.xiaoJingFreed = true;
    state.cat.mood = 'love';
    state.cat.moodTimer = 5;
    state.dialogueQueue.push(...VICTORY_REUNION_DIALOGUE);
    state.dialogueCharCount = 0;
    state.dialoguePostAction = 'victory';
    audio.rescueXiaoJing = true;
    delete state.saveData.campfireCheckpoint;
    evaluateAchievements(state, audio);
    return;
  }

  // Priority 1: Seal Pedestal (6/6 Clues!)
  if (level.sealPedestalTileX && !state.sealUnlocked) {
    const sealX = level.sealPedestalTileX * TILE_SIZE + 8;
    if (Math.abs(player.x + player.w * 0.5 - sealX) < 46) {
      if (player.clues.length >= ALL_CLUE_IDS.length) {
        audio.sealOpen = true;
        state.shakeTimer = 0.45;
        state.shakeIntensity = 4.5;
        state.dialogueQueue.push(...SEAL_UNLOCK_DIALOGUE);
        state.dialogueCharCount = 0;
        state.dialoguePostAction = 'start_boss';
      } else {
        state.dialogueQueue.push(...getSealMissingDialogue(player.clues.length));
        state.dialogueCharCount = 0;
      }
      return;
    }
  }

  // Priority 2: Weapon Pedestal swap/equip!
  for (const ped of state.weaponPedestals) {
    if (ped.pickedUp) continue;
    const dist = Math.hypot(
      player.x + player.w * 0.5 - (ped.x + ped.w * 0.5),
      player.y + player.h * 0.5 - (ped.y + ped.h * 0.5)
    );
    if (dist < 32) {
      equipFromPedestal(state, ped, audio);
      return;
    }
  }

  // Priority 3: Open nearby Treasure Chest!
  for (const chest of state.chests) {
    if (chest.opened) continue;
    const dist = Math.hypot(
      player.x + player.w * 0.5 - (chest.x + chest.w * 0.5),
      player.y + player.h * 0.5 - (chest.y + chest.h * 0.5)
    );
    if (dist < 34) {
      openTreasureChest(state, chest, audio);
      return;
    }
  }

  // Priority 4: Hug Jett!
  triggerHugJett(state, audio);
}

function clearActionBuffers(player: PlayerState): void {
  player.jumpBufferTimer = 0;
  player.bufferedGuard = false;
  player.bufferedDash = null;
  player.bufferedAttack = null;
}

export function pauseOnFocusLoss(state: GameState): void {
  clearActionBuffers(state.player);
  if (
    state.mode === 'playing' && !state.isHomestead && !state.journalOpen &&
    state.dialogueQueue.length === 0 && state.blessingChoices.length === 0 &&
    state.homesteadModal === null
  ) {
    state.mode = 'paused';
  }
}

function bufferActions(player: PlayerState, input: InputSnapshot, dt: number): void {
  player.jumpBufferTimer = input.jumpPressed
    ? JUMP_BUFFER_TIME
    : Math.max(0, player.jumpBufferTimer - dt);

  if (input.dashPressed) {
    player.bufferedDash = {
      timeLeft: DASH_BUFFER_TIME,
      facing: input.right ? 1 : input.left ? -1 : player.facing,
    };
  } else if (player.bufferedDash) {
    player.bufferedDash.timeLeft -= dt;
    if (player.bufferedDash.timeLeft <= 0) player.bufferedDash = null;
  }

  if (input.attackPressed) {
    player.bufferedAttack = { timeLeft: ATTACK_BUFFER_TIME, downHeld: input.downHeld };
  } else if (player.bufferedAttack) {
    player.bufferedAttack.timeLeft -= dt;
    if (player.bufferedAttack.timeLeft <= 0) player.bufferedAttack = null;
  }
}

function updatePlayer(
  state: GameState,
  input: InputSnapshot,
  dt: number,
  audio: GameAudioEvents
): void {
  const { player, level } = state;
  player.animTime += dt;

  ageEffects(player.dashAfterimages, dt);

  if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  if (player.hurtTimer > 0) player.hurtTimer = Math.max(0, player.hurtTimer - dt);
  if (player.dashCooldown > 0) player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  player.liftTimer = Math.max(0, player.liftTimer - dt);
  player.counterTimer = Math.max(0, player.counterTimer - dt);
  player.guardTimer = player.guardTimer <= dt + 1e-6 ? 0 : player.guardTimer - dt;
  player.guardCooldown = player.guardCooldown <= dt + 1e-6 ? 0 : player.guardCooldown - dt;
  if (player.counterTimer === 0) {
    player.counterTargetId = null;
    player.guardedCounter = false;
  }
  if (player.attackTimer > 0) {
    player.attackTimer = Math.max(0, player.attackTimer - dt);
    if (player.attackTimer === 0) player.isDownSlash = false;
  }
  if (player.attackCooldown > 0) player.attackCooldown = Math.max(0, player.attackCooldown - dt);
  if (player.hugBondCooldown > 0) player.hugBondCooldown = Math.max(0, player.hugBondCooldown - dt);
  if (player.vampHealCooldown > 0) player.vampHealCooldown = Math.max(0, player.vampHealCooldown - dt);
  if (player.pipeWarpTimer > 0) {
    player.pipeWarpTimer = Math.max(0, player.pipeWarpTimer - dt);
    if (player.pipeWarpTimer === 0) player.pipeWarpPhase = 'none';
  }
  if (player.meleeComboWindow > 0) {
    player.meleeComboWindow = Math.max(0, player.meleeComboWindow - dt);
  }
  if (player.comboDecayTimer > 0) {
    player.comboDecayTimer = Math.max(0, player.comboDecayTimer - dt);
    if (player.comboDecayTimer === 0) player.comboCount = 0;
  }
  if (player.eatTimer > 0) player.eatTimer = Math.max(0, player.eatTimer - dt);
  if (player.speedBuffTimer > 0) player.speedBuffTimer = Math.max(0, player.speedBuffTimer - dt);
  if (player.attackSpeedBuffTimer > 0) {
    player.attackSpeedBuffTimer = Math.max(0, player.attackSpeedBuffTimer - dt);
  }

  // [R] Human-Cat Bond Ultimate!
  if (input.ultimatePressed && !state.isHomestead) {
    triggerBondUltimate(state, audio);
  }
  updateBondUltimate(state, input, dt, audio);

  if (player.hugTimer > 0) {
    player.hugTimer = Math.max(0, player.hugTimer - dt);
    if (input.left || input.right || input.jumpPressed || input.attackPressed || input.dashPressed || input.downPressed) {
      player.hugTimer = 0;
      state.cat.hugTimer = 0;
    } else player.vx = 0;
  }

  if (tryEnterWarpPipe(state, input, audio)) {
    return;
  }

  const plunge = state.bossTriggered && input.attackPressed &&
    (getActiveWeapon(player) === 'sword' || getActiveWeapon(player) === 'hammer');
  if (input.downHeld && (input.jumpPressed || (input.downPressed && !input.attackPressed) || plunge) &&
      player.dashTimer <= 0 && dropThroughPlatform(player, state.tiles, state.movingPlatforms)) {
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
    player.idleTime = 0;
  }

  if (input.selectSlot !== null) {
    selectWeaponSlot(state, input.selectSlot, audio);
  } else if (input.switchWeaponPressed) {
    toggleWeaponSlot(state, audio);
  }

  const bufferedGuard = player.bufferedGuard;
  player.bufferedGuard = false;
  if ((input.interactPressed || bufferedGuard) && state.bossTriggered) {
    raiseScarf(state);
  } else if (input.interactPressed) {
    handleInteractKey(state, audio);
    if (state.dialogueQueue.length > 0 || state.homesteadModal !== null) {
      return;
    }
  }

  const dashCdBase = hasBlessing(state, 'swift_breeze') ? DASH_COOLDOWN * 0.7 : DASH_COOLDOWN;

  // Shift Wind Dash!
  if (
    player.bufferedDash &&
    player.dashCooldown <= 0 &&
    player.dashTimer <= 0 &&
    (player.onGround || player.canAirDash)
  ) {
    player.dashTimer = DASH_DURATION;
    player.guardTimer = 0;
    player.dodgeAvailable = true;
    player.dashCooldown = dashCdBase;
    player.attackSwingId += 1;
    if (!player.onGround) player.canAirDash = false;
    player.facing = player.bufferedDash.facing;
    player.bufferedDash = null;
    player.vx = player.facing * DASH_SPEED;
    player.vy = 0;
    player.idleTime = 0;
    audio.dash = true;
    for (let i = 0; i < 6; i++) {
      state.particles.push({
        x: player.x + 7,
        y: player.y + 4 + Math.random() * 10,
        vx: -player.facing * (45 + Math.random() * 45),
        vy: (Math.random() - 0.5) * 28,
        size: 2,
        color: i % 2 === 0 ? '#9cf7ff' : '#fff8d6',
        life: 0.24,
        maxLife: 0.24,
        gravity: 0,
        glow: true,
      });
    }
  }

  const isDashing = player.dashTimer > 0;
  const isWhirlwind = player.ultimateActiveTimer > 0 && player.ultimateKind === 'whirlwind';

  if (isDashing) {
    player.dashTimer = Math.max(0, player.dashTimer - dt);
    player.vx = player.facing * DASH_SPEED;
    player.vy = 0;
    if (Math.floor(player.animTime * 60) % 2 === 0) {
      player.dashAfterimages.push({
        x: player.x,
        y: player.y,
        facing: player.facing,
        life: 0.18,
        maxLife: 0.18,
      });
      // Blessing: 疾风烈焰 leaves scorching flame pools along dash path!
      if (hasBlessing(state, 'dash_fire')) {
        state.projectiles.push({
          id: state.nextEntityId++,
          kind: 'flame_trail',
          x: player.x + player.w * 0.5,
          y: player.y + player.h - 4,
          vx: 0,
          vy: 0,
          radius: 7,
          fromEnemy: false,
          damage: 2,
          life: 0.75,
          maxLife: 0.75,
          color: '#ff7034',
          deflected: false,
          pierceLeft: 3,
          bouncesLeft: 0,
          hitEnemyIds: [],
        });
      }
    }
  } else if (!isWhirlwind) {
    if (player.onGround) {
      player.coyoteTimer = COYOTE_TIME;
      player.canAirDash = true;
      player.lastSafeX = player.x;
      player.lastSafeY = player.y;
    } else if (player.coyoteTimer > 0) {
      player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
    }

    const swiftMul = hasBlessing(state, 'swift_breeze') ? 1.18 : 1.0;
    const speedMul = (player.speedBuffTimer > 0 ? 1.45 : 1.0) * swiftMul;
    const maxSpeed = PLAYER_SPEED * speedMul;
    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);

    if (
      moveDir === 0 &&
      !input.jumpPressed &&
      !input.attackPressed &&
      player.onGround &&
      Math.abs(player.vx) < 8
    ) {
      player.idleTime += dt;
    } else {
      player.idleTime = 0;
    }

    if (player.hurtTimer <= 0.1) {
      if (moveDir !== 0) {
        player.facing = moveDir > 0 ? 1 : -1;
        const accel = (player.onGround ? PLAYER_ACCEL : PLAYER_AIR_ACCEL) * speedMul;
        const forwardSpeed = player.vx * moveDir;
        // Let sword lunges carry momentum, then ease back to running speed.
        const nextSpeed = forwardSpeed > maxSpeed && player.attackTimer > 0
          ? Math.max(maxSpeed, forwardSpeed - PLAYER_FRICTION * dt)
          : Math.min(maxSpeed, forwardSpeed + accel * dt);
        player.vx = moveDir * nextSpeed;
      } else if (player.onGround) {
        const decel = PLAYER_FRICTION * dt;
        if (Math.abs(player.vx) <= decel) {
          player.vx = 0;
        } else {
          player.vx -= Math.sign(player.vx) * decel;
        }
      } else {
        player.vx *= Math.max(0, 1 - dt * 2.2);
      }
    }

    if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
      player.vy = JUMP_VELOCITY * (player.speedBuffTimer > 0 ? 1.07 : 1.0);
      player.onGround = false;
      player.coyoteTimer = 0;
      player.jumpBufferTimer = 0;
      audio.jump = true;
      for (let i = 0; i < 4; i++) {
        state.particles.push({
          x: player.x + 3 + i * 3,
          y: player.y + player.h,
          vx: (i - 1.5) * 18,
          vy: -12 - Math.random() * 14,
          size: 2,
          color: '#e8d7b2',
          life: 0.24,
          maxLife: 0.24,
          gravity: 60,
        });
      }
    } else if (player.jumpBufferTimer > 0 && !player.onGround && !state.isHomestead) {
      tryJettJump(state, audio);
    }

    if (!input.jumpHeld && player.vy < -105 && !player.isDownSlash && player.liftTimer <= 0) {
      player.vy *= 0.62;
    }
  }

  if (player.bufferedAttack && !isWhirlwind && !state.isHomestead && player.guardTimer <= 0) {
    if (triggerPlayerAttack(player, state, player.bufferedAttack.downHeld, audio)) {
      player.bufferedAttack = null;
      if (player.counterTimer > 0) tryTeamStrike(state);
    }
  }
  if (input.eatPressed) {
    tryEatFromPouch(state, audio);
  }

  const minX =
    state.bossTriggered && level.bossArenaStartTileX
      ? level.bossArenaStartTileX * TILE_SIZE
      : 0;
  let maxX = level.widthTiles * TILE_SIZE;
  if (level.sealPedestalTileX && !state.sealUnlocked) {
    maxX = level.sealPedestalTileX * TILE_SIZE + 8;
  } else if (state.bossTriggered && (
    level.stageBossKind === 'boss_scarecrow' || level.stageBossKind === 'boss_crab' ||
    level.stageBossKind === 'boss_mushroom' || level.stageBossKind === 'rock_golem' ||
    level.stageBossKind === 'boss_lava_lizard' || level.stageBossKind === 'boss_slime'
  )) {
    maxX = getBossArenaBounds(level).right;
  }

  const moveRes = moveAndCollide(
    player,
    state.tiles,
    dt,
    !isDashing && !isWhirlwind,
    minX,
    maxX,
    state.movingPlatforms
  );

  // Stand atop Mario Warp Pipes cleanly
  if (player.vy >= 0) {
    for (const pipe of state.pipes) {
      const horiz = player.x + player.w > pipe.x + 2 && player.x < pipe.x + pipe.w - 2;
      if (horiz && player.y + player.h >= pipe.y && player.y + player.h <= pipe.y + 10) {
        player.y = pipe.y - player.h;
        player.vy = 0;
        player.onGround = true;
        player.canAirDash = true;
      }
    }
  }

  if (player.onGround) {
    player.canJettJump = true;
    player.liftTimer = 0;
  }
  if (moveRes.inWater || moveRes.inLava || player.y > level.heightTiles * TILE_SIZE + 20) {
    if (state.trial) return rescueRunner(state, audio);
    const isLava = moveRes.inLava;
    for (let i = 0; i < 12; i++) {
      state.particles.push({
        x: player.x + player.w * 0.5,
        y: player.y + player.h - 2,
        vx: (Math.random() - 0.5) * 95,
        vy: -70 - Math.random() * 65,
        size: 2,
        color: isLava ? (i % 2 === 0 ? '#ff912b' : '#ffe86b') : i % 2 === 0 ? '#a9e7ff' : '#e6fbff',
        life: 0.42,
        maxLife: 0.42,
        gravity: 240,
      });
    }
    damagePlayer(state, isLava ? 2 : 1, player.x + player.w * 0.5, audio);
    if (state.mode === 'playing') {
      player.x = player.lastSafeX;
      player.y = player.lastSafeY - 6;
      player.vx = 0;
      player.vy = -125;
    }
  }
}

function updateProjectiles(state: GameState, dt: number, audio: GameAudioEvents): void {
  const { player } = state;

  for (const proj of state.projectiles) {
    proj.life -= dt;

    if (proj.kind === 'boomerang') {
      proj.spinAngle = (proj.spinAngle ?? 0) + dt * 20;
      if (!proj.returning && proj.life < proj.maxLife * 0.58) {
        proj.returning = true;
        proj.hitEnemyIds = [];
      }
      if (proj.returning) {
        const dx = player.x + player.w * 0.5 - proj.x;
        const dy = player.y + player.h * 0.5 - proj.y;
        const dist = Math.hypot(dx, dy) || 1;
        proj.vx = (dx / dist) * 280;
        proj.vy = (dy / dist) * 280;
        if (dist < 14) proj.life = 0;
      }
    }

    if (proj.homing && !proj.fromEnemy) {
      let bestTarget = null;
      let bestDist = 190;
      for (const e of state.enemies) {
        if (!e.alive || proj.hitEnemyIds.includes(e.id)) continue;
        if (isBossKind(e.kind) && !state.bossTriggered) continue;
        const d = Math.hypot(e.x + e.w * 0.5 - proj.x, e.y + e.h * 0.5 - proj.y);
        if (d < bestDist) {
          bestDist = d;
          bestTarget = e;
        }
      }
      if (bestTarget) {
        const tx = bestTarget.x + bestTarget.w * 0.5;
        const ty = bestTarget.y + bestTarget.h * 0.5;
        const speed = Math.hypot(proj.vx, proj.vy) || 215;
        const desiredAngle = Math.atan2(ty - proj.y, tx - proj.x);
        const curAngle = Math.atan2(proj.vy, proj.vx);
        let diff = desiredAngle - curAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const nextAngle = curAngle + Math.max(-dt * 5.0, Math.min(dt * 5.0, diff));
        proj.vx = Math.cos(nextAngle) * speed;
        proj.vy = Math.sin(nextAngle) * speed;
      }
    }

    if (proj.kind === 'pumpkin' || proj.kind === 'enemy_pumpkin' || proj.kind === 'magma_ball') {
      proj.vy += 420 * dt;
    } else if (proj.kind === 'acorn') {
      proj.vy += 110 * dt;
    } else if (proj.fromEnemy && proj.kind === 'spore' && proj.vy < 45) {
      proj.vy += 18 * dt;
    }

    proj.x += proj.vx * dt;
    proj.y += proj.vy * dt;

    if (proj.kind === 'sea_wave' || proj.kind === 'spore_current' || proj.kind === 'boulder') {
      const { left, right } = getBossArenaBounds(state.level);
      if (proj.x < left - proj.radius || proj.x > right + proj.radius) proj.life = 0;
    }

    // Terrain collisions for arcing bombs, enemy pumpkins and cat meteors.
    const tx = Math.floor(proj.x / TILE_SIZE);
    const ty = Math.floor(proj.y / TILE_SIZE);
    const hitSolid = Boolean(state.tiles[ty] && isSolidTile(state.tiles[ty][tx]));

    if (proj.kind === 'pumpkin' && hitSolid) {
      const spawnClusters = !proj.isMiniPumpkin && (player.weaponLevels.pumpkin ?? 1) >= 3;
      triggerPumpkinExplosion(
        state,
        proj.x,
        proj.y,
        proj.explosiveRadius ?? 44,
        proj.damage,
        audio,
        spawnClusters
      );
      proj.life = 0;
    } else if (proj.kind === 'cat_meteor' && hitSolid) {
      triggerPumpkinExplosion(
        state,
        proj.x,
        proj.y,
        proj.explosiveRadius ?? 38,
        proj.damage,
        audio,
        false,
        proj.stunDuration ?? 1.5
      );
      proj.life = 0;
    } else if (proj.kind === 'enemy_pumpkin' && hitSolid) {
      proj.life = 0;
      audio.scarecrowLand = true;
      for (let i = 0; i < 8; i++) {
        state.particles.push({
          x: proj.x,
          y: ty * TILE_SIZE - 2,
          vx: (Math.random() - 0.5) * 102,
          vy: -25 - Math.random() * 64,
          size: i % 2 === 0 ? 2 : 3,
          color: i % 2 === 0 ? '#ffe5a0' : '#ef7928',
          life: 0.38,
          maxLife: 0.38,
          gravity: 160,
        });
      }
    } else if ((proj.kind === 'magma_ball' || proj.kind === 'stalactite' || proj.kind === 'boulder') && hitSolid) {
      proj.life = 0;
    }

    if ((proj.kind === 'star' || proj.kind === 'cat_meteor') && Math.floor(state.elapsedTime * 40) % 2 === 0) {
      state.particles.push({
        x: proj.x,
        y: proj.y,
        vx: (Math.random() - 0.5) * 18,
        vy: (Math.random() - 0.5) * 18,
        size: proj.kind === 'cat_meteor' ? 3 : 2,
        color: proj.kind === 'cat_meteor' ? '#7ef2ff' : '#fff5b8',
        life: 0.2,
        maxLife: 0.2,
        gravity: 0,
        glow: true,
      });
    }
  }
  state.projectiles = state.projectiles.filter((p) => p.life > 0);
}

function ageEffects<T extends { life: number }>(effects: T[], dt: number, update?: (effect: T, dt: number) => void): void {
  let liveCount = 0;
  for (const effect of effects) {
    effect.life -= dt;
    if (effect.life <= 0) continue;
    update?.(effect, dt);
    effects[liveCount++] = effect;
  }
  effects.length = liveCount;
}

function moveParticle(particle: Particle, dt: number): void {
  particle.vy += particle.gravity * dt;
  particle.x += particle.vx * dt;
  particle.y += particle.vy * dt;
}

function moveFloatingText(text: FloatingText, dt: number): void {
  text.y += text.vy * dt;
  text.vy *= Math.max(0, 1 - dt * 2.5);
}

function updateEffects(state: GameState, dt: number): void {
  ageEffects(state.particles, dt, moveParticle);
  ageEffects(state.floatingTexts, dt, moveFloatingText);
  ageEffects(state.slashes, dt);
}

function updateCamera(state: GameState, dt: number): void {
  const { player, level } = state;
  const worldW = level.widthTiles * TILE_SIZE;
  const worldH = level.heightTiles * TILE_SIZE;
  const maxCamX = Math.max(0, worldW - WORLD_VIEW_W);
  const maxCamY = Math.max(0, worldH - WORLD_VIEW_H);

  let targetX: number;
  let targetY = player.y - WORLD_VIEW_H * .62;
  if (state.bossTriggered && level.bossArenaStartTileX) {
    const arenaStartPx = level.bossArenaStartTileX * TILE_SIZE;
    const center = player.x + player.w / 2;
    const boss = state.enemies.find((e) => e.alive && e.kind === level.stageBossKind);
    // Frame both combatants, but leave the player room to dodge at either edge.
    const lead = boss ? (boss.x + boss.w / 2 - center) * .44 : player.facing * 22;
    const limit = WORLD_VIEW_W * .32;
    targetX = Math.min(maxCamX, Math.max(arenaStartPx,
      center + Math.max(-limit, Math.min(limit, lead)) - WORLD_VIEW_W / 2));
    if (boss) {
      // Air vents and double jumps can carry the hero well above a grounded
      // boss. Keep the floor inside the frame without hiding the hero in the HUD.
      const floor = Math.max(boss.homeY + boss.h, boss.y + boss.h, player.y + player.h);
      const high = Math.min(player.y, boss.y);
      const seeFloor = floor - WORLD_VIEW_H + 39;
      const seeHeads = high - 42;
      targetY = Math.max(seeFloor, Math.min(seeHeads, targetY));
      if (seeFloor > seeHeads) targetY = Math.min(seeFloor, player.y - 24);
    }
  } else {
    targetX = player.x + player.w * 0.5 + player.facing * 26 - WORLD_VIEW_W * 0.44;
    targetX = Math.max(0, Math.min(maxCamX, targetX));
  }

  targetY = Math.max(0, Math.min(maxCamY, targetY));
  state.cameraX += (targetX - state.cameraX) * Math.min(1, dt * 7.2);
  state.cameraY += (targetY - state.cameraY) * Math.min(1, dt * 6.5);
}

function stepDialogue(
  state: GameState,
  input: InputSnapshot,
  dt: number,
  audio: GameAudioEvents
): boolean {
  if (state.dialogueQueue.length === 0) return false;

  const current = state.dialogueQueue[0];
  if (input.skipDialogue) {
    // Always complete the original post-action, including the seal and reunion.
    state.dialogueQueue.length = 1;
    state.dialogueCharCount = current.text.length;
  }
  state.dialogueCharCount = Math.min(current.text.length, state.dialogueCharCount + dt * 42);

  const advance =
    input.skipDialogue ||
    input.confirmPressed ||
    input.jumpPressed ||
    input.attackPressed ||
    input.interactPressed;

  if (advance) {
    if (state.dialogueCharCount < current.text.length - 1) {
      state.dialogueCharCount = current.text.length;
    } else {
      state.dialogueQueue.shift();
      state.dialogueCharCount = 0;
      if (state.dialogueQueue.length === 0) {
        const action = state.dialoguePostAction;
        state.dialoguePostAction = 'none';
        if (action === 'stage_clear') {
          state.mode = 'stage_clear';
          state.stageClearTimer = 0;
          state.player.score += 350;
          syncStateToSave(state);
          audio.stageClear = true;
        } else if (action === 'start_boss') {
          state.sealUnlocked = true;
          state.bossTriggered = true;
          state.bossIntroTimer = BOSS_INTRO_DURATION;
          state.bossIntroTitle = state.level.bossTitle ?? '暗影皇座 · 三形态史莱姆王';
          state.bossIntroSubtitle = state.level.bossSubtitle ?? '绿冠 → 紫晶荆棘 → 浮空星冠领主！';
          state.player.x = (state.level.bossArenaStartTileX ?? 192) * TILE_SIZE + 28;
          state.cat.x = state.player.x - 20;
          audio.bossIntro = true;
        } else if (action === 'victory') {
          state.mode = 'victory';
          state.player.score += 800;
          syncStateToSave(state);
          audio.victory = true;
        }
      }
    }
  }
  return true;
}

export function stepGame(
  state: GameState,
  input: InputSnapshot,
  rawDt: number
): GameAudioEvents {
  const audio: GameAudioEvents = {};
  const dt = Math.min(0.05, Math.max(0, rawDt));
  if (state.mode === 'trial_finish') return audio;
  state.elapsedTime += dt;

  if (
    state.mode !== 'playing' || state.dialogueQueue.length > 0 ||
    state.homesteadModal !== null || state.blessingChoices.length > 0 ||
    state.journalOpen || input.pausePressed || input.journalPressed
  ) {
    clearActionBuffers(state.player);
  }

  // Achievement unlock toasts decay smoothly in all modes
  for (const toast of state.achievementToasts) toast.timer -= dt;
  state.achievementToasts = state.achievementToasts.filter((t) => t.timer > 0);

  if (state.totemOverlayTimer > 0) {
    state.totemOverlayTimer = Math.max(0, state.totemOverlayTimer - dt);
  }
  if (state.warpFlashTimer > 0) {
    state.warpFlashTimer = Math.max(0, state.warpFlashTimer - dt);
  }

  // Title Screen
  if (state.mode === 'title') {
    if (input.homesteadPressed) {
      const fresh = enterHomestead(extractProgress(state));
      Object.assign(state, fresh);
      audio.jump = true;
      return audio;
    }
    if (input.selectLevelIndex !== null) {
      state.selectedTitleLevel = Math.max(0, Math.min(ALL_LEVELS.length - 1, input.selectLevelIndex));
    }
    state.player.idleTime += dt;
    state.player.animTime += dt;
    state.cat.animTime += dt;
    const idleInput: InputSnapshot = {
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
    };
    updatePlayer(state, idleInput, dt, {});
    updateCatCompanion(state, dt, {});
    updateCamera(state, dt);

    if (input.confirmPressed || input.jumpPressed) {
      const fresh = startSelectedTitleLevel(state);
      Object.assign(state, fresh);
      audio.jump = true;
    }
    return audio;
  }

  if (state.mode === 'paused') {
    if (input.homesteadPressed) {
      const fresh = enterHomestead(extractProgress(state));
      Object.assign(state, fresh);
      audio.jump = true;
      return audio;
    }
    if (input.selectLevelIndex !== null) {
      const carry = extractProgress(state);
      const fresh = startNewGame(input.selectLevelIndex, true, carry);
      Object.assign(state, fresh);
      audio.jump = true;
      return audio;
    }
    if (input.pausePressed || input.confirmPressed) {
      state.mode = 'playing';
    }
    return audio;
  }

  if (state.mode === 'stage_clear') {
    state.stageClearTimer += dt;
    state.player.animTime += dt;
    state.cat.animTime += dt;
    state.cat.mood = 'love';
    updateEffects(state, dt);
    if (input.homesteadPressed) {
      Object.assign(state, returnToHomestead(state));
      audio.jump = true;
      return audio;
    }
    if (
      state.stageClearTimer > 0.7 &&
      (input.confirmPressed || input.jumpPressed)
    ) {
      const next = advanceToNextLevel(state);
      Object.assign(state, next);
    }
    return audio;
  }

  if (state.mode === 'victory') {
    state.player.animTime += dt;
    state.cat.animTime += dt;
    updateEffects(state, dt);
    if (state.practice && input.restartPressed && !input.homesteadPressed) {
      Object.assign(state, startBossPractice(state.practice.wave, state.practice.returnProgress, audio));
    } else if (input.homesteadPressed || input.confirmPressed || input.jumpPressed) {
      Object.assign(state, returnToHomestead(state));
      audio.jump = true;
    }
    return audio;
  }

  if (state.mode === 'gameover') {
    state.player.animTime += dt;
    state.cat.animTime += dt;
    updateEffects(state, dt);
    if (input.homesteadPressed) {
      Object.assign(state, returnToHomestead(state));
      audio.jump = true;
      return audio;
    }
    const hasLitCp = state.checkpoints.some((c) => c.lit);
    if (hasLitCp && (input.confirmPressed || input.jumpPressed)) {
      respawnAtCheckpoint(state);
      audio.checkpointLit = true;
    } else if (input.restartPressed || (!hasLitCp && (input.confirmPressed || input.jumpPressed))) {
      const carry = extractProgress(state);
      const fresh = state.practice
        ? startBossPractice(state.practice.wave, carry, audio)
        : state.isBossRush
        ? startBossRush(carry, audio)
        : startNewGame(state.levelIndex, false, carry);
      Object.assign(state, fresh);
      audio.jump = true;
    }
    return audio;
  }

  // Playing mode: 3-Choose-1 Roguelike Blessing Draft Modal!
  if (state.blessingChoices.length > 0) {
    updateEffects(state, dt * 0.5);
    if (
      input.selectLevelIndex !== null &&
      input.selectLevelIndex >= 0 &&
      input.selectLevelIndex < state.blessingChoices.length
    ) {
      applyBlessingChoice(state, input.selectLevelIndex, audio);
    }
    return audio;
  }

  // Homestead Station Modal open -> pause yard movement cleanly!
  if (state.homesteadModal !== null) {
    updateEffects(state, dt * 0.5);
    if (input.pausePressed) {
      state.homesteadModal = null;
    }
    return audio;
  }

  // Dialogue pauses combat cleanly
  if (state.dialogueQueue.length > 0) {
    state.player.animTime += dt;
    state.cat.animTime += dt;
    updateEffects(state, dt);
    updateCamera(state, dt);
    stepDialogue(state, input, dt, audio);
    return audio;
  }

  if (input.journalPressed && !state.trial) {
    state.journalOpen = !state.journalOpen;
    return audio;
  }
  if (state.journalOpen) {
    if (input.pausePressed) state.journalOpen = false;
    return audio;
  }

  if (input.pausePressed) {
    state.mode = 'paused';
    return audio;
  }

  if (input.homesteadPressed && !state.isHomestead) {
    const fresh = enterHomestead(extractProgress(state));
    Object.assign(state, fresh);
    audio.jump = true;
    return audio;
  }

  if (state.trial) {
    const run = state.trial;
    if (input.restartPressed) {
      Object.assign(state, startTimeTrial(run.course, run.returnProgress));
      audio.switchClick = true;
      return audio;
    }
    if (dt === 0) return audio;
    if (!run.ticks && !(input.left || input.right || input.jumpPressed || input.dashPressed)) {
      state.player.animTime += dt;
      state.cat.animTime += dt;
      return audio;
    }
    // The same 60 Hz input clock drives motion, platform phase, splits and
    // the ghost. No combat, adventure pickups, or adventure writes in a race.
    run.ticks++;
    const controls = {
      ...input, attackPressed: false, ultimatePressed: false, switchWeaponPressed: false,
      selectSlot: null, interactPressed: false, eatPressed: false,
    };
    bufferActions(state.player, controls, dt);
    updateMovingPlatforms(state, dt);
    updateUpdrafts(state, dt);
    const falls = run.falls;
    updatePlayer(state, controls, dt, audio);
    if (falls === run.falls) {
      checkTrialGate(state, audio);
      updateCatCompanion(state, dt, audio);
    }
    updateEffects(state, dt);
    updateCamera(state, falls === run.falls ? dt : Infinity);
    return audio;
  }

  // A guardian's title card should never hide a live attack or eat into a
  // timed challenge. Keep the clock still while drafting a blessing, too.
  const engage = input.attackPressed || input.dashPressed || input.ultimatePressed || input.confirmPressed ||
    input.jumpPressed || input.interactPressed;
  if (state.bossIntroTimer > 0 && state.bossTriggered && !engage &&
      state.enemies.some(e => e.alive && e.kind === state.level.stageBossKind)) {
    state.bossIntroTimer = Math.max(0, state.bossIntroTimer - dt);
    clearActionBuffers(state.player);
    updateCamera(state, dt);
    state.player.animTime += dt;
    state.cat.animTime += dt;
    updateEffects(state, dt);
    return audio;
  }
  state.bossIntroTimer = 0;

  if (state.stageBannerTimer > 0) state.stageBannerTimer = Math.max(0, state.stageBannerTimer - dt);
  if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);

  // Keep input responsive without advancing cooldowns or aging the queue during hit-stop.
  bufferActions(state.player, input, state.hitStopTimer > 0 ? 0 : dt);
  if (state.hitStopTimer > 0) {
    if (state.bossTriggered && input.interactPressed) state.player.bufferedGuard = true;
    state.hitStopTimer = Math.max(0, state.hitStopTimer - dt);
    updateEffects(state, dt * 0.35);
    return audio;
  }

  if (state.isHomestead) {
    updateHomesteadAmbient(state, dt);
  }

  updateMovingPlatforms(state, dt);
  updateUpdrafts(state, dt, input.downHeld || (state.player.isDownSlash && state.player.attackTimer > 0));
  updatePlayer(state, input, dt, audio);
  if (state.mode !== 'playing') {
    updateEffects(state, dt);
    return audio;
  }

  // Trigger Stage Boss Arena + Dramatic Cinematic Letterbox Intro (Stages 1..6)!
  if (
    !state.isHomestead &&
    !state.isBossRush &&
    state.sealUnlocked &&
    !state.bossTriggered &&
    state.level.bossArenaStartTileX &&
    state.level.stageBossKind &&
    state.player.x >= (state.level.bossArenaStartTileX + 1.5) * TILE_SIZE
  ) {
    const aliveStageBoss = state.enemies.find(
      (e) => e.alive && e.kind === state.level.stageBossKind
    );
    if (aliveStageBoss) {
      state.bossTriggered = true;
      state.bossIntroTimer = BOSS_INTRO_DURATION;
      state.bossIntroTitle = state.level.bossTitle ?? '关底王者登场！';
      state.bossIntroSubtitle = state.level.bossSubtitle ?? '全力迎战！';
      audio.bossIntro = true;
    }
  }

  // Periodic mushroom refresh in Stage 6 Boss Arena
  if (state.bossTriggered && state.level.hasBoss && !state.isBossRush) {
    state.bossMushroomRespawnTimer -= dt;
    if (state.bossMushroomRespawnTimer <= 0) {
      state.bossMushroomRespawnTimer = 11.5;
      const boss = state.enemies.find((enemy) => enemy.alive && enemy.kind === 'boss_slime');
      const arenaStart = state.level.bossArenaStartTileX ?? Infinity;
      if (boss) {
        const supplies = state.mushrooms.filter((m) => !m.collected && m.encounterBossId === boss.id);
        const emptySpots = state.level.mushrooms.filter((m) =>
          m.tileX >= arenaStart && !supplies.some((item) => item.x === m.tileX * TILE_SIZE + 1)
        );
        if (supplies.length < 3 && emptySpots.length > 0) {
          const pick = emptySpots[Math.floor(Math.random() * emptySpots.length)];
          state.mushrooms.push(createMushroomItem(pick, state.nextEntityId++, 0, boss.id));
        }
      }
    }
  }

  updateCheckpoints(state, dt, audio);
  updateSpikePipes(state, dt, audio);
  if (audio.gameover) {
    updateEffects(state, dt);
    return audio;
  }
  updateSwitches(state, audio);
  updateBreakables(state, audio);
  updateCatCompanion(state, dt, audio);
  updateEnemies(state, dt, audio);
  if (audio.gameover) {
    updateEffects(state, dt);
    return audio;
  }
  updateProjectiles(state, dt, audio);
  resolveCombat(state, audio);
  if (audio.gameover) {
    updateEffects(state, dt);
    return audio;
  }
  updateMushrooms(state, dt, audio);
  if (state.enemies.some((enemy) => !enemy.alive && enemy.encounterBossId !== undefined)) {
    state.enemies = state.enemies.filter((enemy) => enemy.alive || enemy.encounterBossId === undefined);
  }
  if (state.mushrooms.some((item) => item.collected && item.encounterBossId !== undefined)) {
    state.mushrooms = state.mushrooms.filter((item) => !item.collected || item.encounterBossId === undefined);
  }
  updateChestsAndTotems(state, dt, audio);
  updateWeaponPedestals(state, dt, audio);
  updateWindChimes(state, audio);
  updateClues(state, dt, audio);
  updateBossRush(state, dt, audio);
  updateEffects(state, dt);
  updateCamera(state, dt);

  return audio;
}
