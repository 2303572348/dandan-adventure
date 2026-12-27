import { openBlessingDraft } from './blessings';
import { createEnemy } from './enemies';
import { evaluateAchievements, persistSaveData } from './saveSystem';
import {
  EnemyKind,
  BOSS_INTRO_DURATION,
  GameAudioEvents,
  GameState,
  LevelDefinition,
  TILE_SIZE,
  TileType,
} from './types';

export interface BossRushWaveSpec {
  kind: EnemyKind;
  title: string;
  subtitle: string;
}

export const BOSS_RUSH_WAVES: BossRushWaveSpec[] = [
  { kind: 'boss_scarecrow', title: '第 1 战 · 暴走南瓜稻草人', subtitle: '跳过镰刀，躲开南瓜落点，等待护甲打开' },
  { kind: 'boss_crab', title: '第 2 战 · 海盗巨钳蟹船长', subtitle: '攻击背后，或把浪打回去掀开钳盾' },
  { kind: 'boss_mushroom', title: '第 3 战 · 幻光菌伞女王', subtitle: '看孢子扫哪一层，换到安全的高度' },
  { kind: 'rock_golem', title: '第 4 战 · 晶石岩石傀儡·觉醒', subtitle: '引它砸中发光的裂晶，趁晶核露出时追击' },
  { kind: 'boss_lava_lizard', title: '第 5 战 · 熔岩炎魔蜥', subtitle: '借热气升空，下劈发亮的背甲' },
  { kind: 'boss_slime', title: '最终战 · 三形态进化史莱姆王', subtitle: '绿冠 → 紫晶 → 浮空星冠终极决战' },
];

export function buildBossRushLevel(): LevelDefinition {
  const width = 44;
  const height = 22;
  const tiles: TileType[][] = Array.from({ length: height }, () =>
    Array.from({ length: width }, () => TileType.Air)
  );
  // Grand Stone Colosseum floor + 3 tactical combat platforms!
  for (let y = 16; y < height; y++) {
    for (let x = 0; x < width; x++) {
      tiles[y][x] = TileType.Brick;
    }
  }
  for (let x = 8; x <= 14; x++) tiles[12][x] = TileType.OneWayWood;
  for (let x = 29; x <= 35; x++) tiles[12][x] = TileType.OneWayWood;
  for (let x = 18; x <= 25; x++) tiles[9][x] = TileType.OneWayWood;

  return {
    index: 6,
    id: 'boss_rush',
    name: '王者连战擂台 · Boss Rush',
    shortName: 'Boss连战',
    subtitle: '连续迎战全部 6 大风貌守护王者！',
    biome: 'ruins',
    widthTiles: width,
    heightTiles: height,
    tiles,
    spawnTile: { x: 6, y: 14 },
    checkpoints: [],
    goalTileX: 40,
    hasBoss: true,
    bossArenaStartTileX: 1,
    stageBossKind: 'boss_scarecrow',
    bossTitle: BOSS_RUSH_WAVES[0].title,
    bossSubtitle: BOSS_RUSH_WAVES[0].subtitle,
    enemies: [],
    mushrooms: [
      { kind: 'red', tileX: 11, tileY: 11 },
      { kind: 'glow', tileX: 21, tileY: 8 },
      { kind: 'golden', tileX: 32, tileY: 11 },
    ],
    chests: [],
    weaponPedestals: [],
    clues: [],
    pipes: [],
    spikePipes: [],
    updrafts: [
      { tileX: 15, topTileY: 8, widthTiles: 2, heightTiles: 8, style: 'wind' },
      { tileX: 27, topTileY: 8, widthTiles: 2, heightTiles: 8, style: 'wind' },
    ],
    movingPlatforms: [],
    switches: [],
    breakables: [],
    props: [
      { kind: 'ruin_arch', x: 2 * TILE_SIZE, y: 16 * TILE_SIZE, layer: 'back' },
      { kind: 'lantern', x: 5 * TILE_SIZE, y: 16 * TILE_SIZE, layer: 'back' },
      { kind: 'ruin_pillar', x: 14 * TILE_SIZE, y: 16 * TILE_SIZE, layer: 'back' },
      { kind: 'ruin_pillar', x: 28 * TILE_SIZE, y: 16 * TILE_SIZE, layer: 'back' },
      { kind: 'lantern', x: 37 * TILE_SIZE, y: 16 * TILE_SIZE, layer: 'back' },
      { kind: 'ruin_arch', x: 38 * TILE_SIZE, y: 16 * TILE_SIZE, layer: 'back' },
    ],
  };
}

export function spawnBossRushWave(
  state: GameState,
  waveIndex: number,
  audio: GameAudioEvents
): void {
  const spec = BOSS_RUSH_WAVES[waveIndex];
  if (!spec) return;

  state.bossRushWave = waveIndex;
  Object.assign(state.player, {
    guardTimer: 0, guardCooldown: 0, bufferedGuard: false,
    guardedCounter: false, counterTimer: 0, counterTargetId: null,
  });
  state.bossTriggered = true;
  state.sealUnlocked = true;
  state.level.stageBossKind = spec.kind;
  state.level.bossTitle = spec.title;
  state.level.bossSubtitle = spec.subtitle;
  state.level.props = state.level.props.filter((prop) => prop.kind !== 'crystal_seam' && prop.kind !== 'vent_grate');
  state.updrafts = state.updrafts.filter((zone) => zone.style !== 'heat');
  if (spec.kind === 'rock_golem') {
    for (const tileX of [13, 29]) {
      state.level.props.push({
        kind: 'crystal_seam',
        x: tileX * TILE_SIZE,
        y: 16 * TILE_SIZE,
        layer: 'front',
      });
    }
  }
  if (spec.kind === 'boss_lava_lizard') {
    for (const tileX of [11, 31]) {
      state.updrafts.push({
        x: tileX * TILE_SIZE, y: 10 * TILE_SIZE, w: 3 * TILE_SIZE, h: 6 * TILE_SIZE,
        style: 'heat', strength: 1220,
      });
      state.level.props.push({ kind: 'vent_grate', x: tileX * TILE_SIZE, y: 16 * TILE_SIZE, layer: 'back' });
    }
  }

  // Clear leftover enemy projectiles & minions
  state.projectiles = state.projectiles.filter((p) => p.life > 0 && !p.fromEnemy && !p.deflected);
  state.enemies = [];

  const playerTile = Math.floor(state.player.x / TILE_SIZE);
  const spawnOnRight = playerTile < state.level.widthTiles / 2;
  const boss = createEnemy(state.nextEntityId++, {
    kind: spec.kind,
    tileX: playerTile + (spawnOnRight ? 15 : -15),
    tileY: spec.kind === 'boss_mushroom' ? 10 : 15,
  });
  boss.facing = spawnOnRight ? -1 : 1;
  state.enemies.push(boss);

  // Trigger dramatic Boss Cinematic Letterbox Intro!
  state.bossIntroTimer = BOSS_INTRO_DURATION;
  state.bossIntroTitle = spec.title;
  state.bossIntroSubtitle = spec.subtitle;
  audio.bossIntro = true;

  // Refill arena supply mushrooms between bosses!
  if (waveIndex > 0) {
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 4);
    state.mushrooms = [
      {
        id: state.nextEntityId++,
        kind: 'red',
        x: 11 * TILE_SIZE + 1,
        y: 12 * TILE_SIZE - 14,
        w: 14,
        h: 14,
        bobPhase: 0,
        collected: false,
      },
      {
        id: state.nextEntityId++,
        kind: 'glow',
        x: 21 * TILE_SIZE + 1,
        y: 9 * TILE_SIZE - 14,
        w: 14,
        h: 14,
        bobPhase: 1,
        collected: false,
      },
      {
        id: state.nextEntityId++,
        kind: 'golden',
        x: 32 * TILE_SIZE + 1,
        y: 12 * TILE_SIZE - 14,
        w: 14,
        h: 14,
        bobPhase: 2,
        collected: false,
      },
    ];
  }
}

export function updateBossRush(
  state: GameState,
  dt: number,
  audio: GameAudioEvents
): void {
  if (!state.isBossRush || state.mode !== 'playing') return;
  state.bossRushTimer += dt;

  const waveSpec = BOSS_RUSH_WAVES[state.bossRushWave];
  if (!waveSpec) return;

  const bossAlive = state.enemies.some((e) => e.alive && e.kind === waveSpec.kind);
  if (bossAlive) return;

  if (state.practice) {
    state.bossTriggered = false;
    state.mode = 'victory';
    audio.victory = true;
    return;
  }

  // Wave cleared!
  const nextWave = state.bossRushWave + 1;
  if (nextWave < BOSS_RUSH_WAVES.length) {
    // Offer a 3-choose-1 Roguelike Blessing before next boss!
    openBlessingDraft(state);
    spawnBossRushWave(state, nextWave, audio);
  } else {
    // ALL 6 BOSSES DEFEATED — BOSS RUSH VICTORY!
    const t = Math.round(state.bossRushTimer * 10) / 10;
    const prevBest = state.saveData.stats.bossRushBestTime;
    if (prevBest === null || t < prevBest) {
      state.saveData.stats.bossRushBestTime = t;
    }
    if (!state.bossRushTookDamage) {
      state.saveData.stats.bossRushNoHit = true;
    }
    state.player.coins += 200;
    state.saveData.coins = state.player.coins;
    state.player.score += 3000;
    evaluateAchievements(state, audio);
    persistSaveData(state.saveData);
    state.mode = 'victory';
    audio.victory = true;
  }
}
