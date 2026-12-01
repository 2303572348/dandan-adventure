import { ALL_CLUE_IDS } from './story';
import {
  AdventureCheckpoint,
  ClueId,
  LevelDefinition,
  LevelProp,
  SaveData,
  TILE_SIZE,
  TileType,
  WarpPipe,
} from './types';

const LEVEL_HEIGHT_TILES = 22;
const BASE_GROUND_ROW = 16;

function createEmptyGrid(width: number, height: number): TileType[][] {
  return Array.from({ length: height }, () =>
    Array.from({ length: width }, () => TileType.Air)
  );
}

function fillRect(
  grid: TileType[][],
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  tile: TileType
): void {
  for (let y = Math.max(0, y0); y <= Math.min(grid.length - 1, y1); y++) {
    for (let x = Math.max(0, x0); x <= Math.min(grid[0].length - 1, x1); x++) {
      grid[y][x] = tile;
    }
  }
}

function addPlatform(
  grid: TileType[][],
  xStart: number,
  xEnd: number,
  row: number,
  tile: TileType = TileType.OneWayWood
): void {
  fillRect(grid, xStart, row, xEnd, row, tile);
}

function addHazardLiquid(
  grid: TileType[][],
  xStart: number,
  xEnd: number,
  liquid: TileType.Water | TileType.Lava,
  surfaceRow = BASE_GROUND_ROW + 1
): void {
  fillRect(grid, xStart, BASE_GROUND_ROW, xEnd, surfaceRow - 1, TileType.Air);
  fillRect(grid, xStart, surfaceRow, xEnd, LEVEL_HEIGHT_TILES - 1, liquid);
}

function makePipePair(
  idPrefix: string,
  entranceTileX: number,
  entranceGroundRow: number,
  vaultTileX: number,
  vaultGroundRow: number,
  style: WarpPipe['style'],
  vaultLabel: string
): WarpPipe[] {
  const pipeW = 24;
  const pipeH = 26;
  const entX = entranceTileX * TILE_SIZE;
  const entY = entranceGroundRow * TILE_SIZE - pipeH;
  const vX = vaultTileX * TILE_SIZE;
  const vY = vaultGroundRow * TILE_SIZE - pipeH;
  return [
    {
      id: `${idPrefix}_in`,
      x: entX,
      y: entY,
      w: pipeW,
      h: pipeH,
      destX: vX + 28,
      destY: vY - 4,
      style,
      label: vaultLabel,
    },
    {
      id: `${idPrefix}_out`,
      x: vX,
      y: vY,
      w: pipeW,
      h: pipeH,
      destX: entX + 26,
      destY: entY - 4,
      style,
      label: '返回地面',
    },
  ];
}

function propAt(
  kind: LevelProp['kind'],
  tileX: number,
  groundRow = BASE_GROUND_ROW,
  layer: 'back' | 'front' = 'back'
): LevelProp {
  return { kind, x: tileX * TILE_SIZE, y: groundRow * TILE_SIZE, layer };
}

// ============================================================
// 第 1 关 · 晨曦农场 (Sunlit Meadow Farm — 230 tiles + Jett Guidance!)
// ============================================================
function buildLevel1Farm(): LevelDefinition {
  const width = 230;
  const tiles = createEmptyGrid(width, LEVEL_HEIGHT_TILES);
  fillRect(tiles, 0, BASE_GROUND_ROW, width - 1, LEVEL_HEIGHT_TILES - 1, TileType.Ground);

  // Rolling hills
  fillRect(tiles, 44, 15, 54, 21, TileType.Ground);
  fillRect(tiles, 86, 15, 96, 21, TileType.Ground);
  fillRect(tiles, 128, 14, 138, 21, TileType.Ground);
  fillRect(tiles, 174, 15, 186, 21, TileType.Ground);

  // Brooks & streams
  addHazardLiquid(tiles, 25, 27, TileType.Water);
  addHazardLiquid(tiles, 68, 72, TileType.Water);
  addHazardLiquid(tiles, 108, 114, TileType.Water); // Extended by Switch Plate!
  addHazardLiquid(tiles, 152, 157, TileType.Water);
  addHazardLiquid(tiles, 198, 202, TileType.Water);

  // Platforms
  addPlatform(tiles, 16, 21, 13, TileType.OneWayWood);
  addPlatform(tiles, 24, 28, 15, TileType.OneWayWood);
  addPlatform(tiles, 56, 62, 13, TileType.OneWayWood);
  addPlatform(tiles, 98, 104, 13, TileType.OneWayWood);
  addPlatform(tiles, 116, 123, 12, TileType.OneWayWood); // Totem chest loft
  addPlatform(tiles, 141, 147, 12, TileType.OneWayWood);
  addPlatform(tiles, 164, 170, 13, TileType.OneWayWood);
  addPlatform(tiles, 188, 194, 12, TileType.OneWayWood);

  // Secret Sky Garden reachable via Mario Green Pipe at tile 34!
  fillRect(tiles, 28, 3, 48, 3, TileType.Ground);

  const pipes = makePipePair('farm_pipe', 34, BASE_GROUND_ROW, 30, 3, 'green', '秘密花房');

  return {
    index: 0,
    id: 'farm',
    name: '第一关 · 晨曦农场',
    shortName: '晨曦农场',
    subtitle: '向日葵田与秘密管道',
    biome: 'farm',
    widthTiles: width,
    heightTiles: LEVEL_HEIGHT_TILES,
    tiles,
    spawnTile: { x: 4, y: 14 },
    checkpoints: [
      { x: 80, y: 15 },
      { x: 162, y: 15 },
      { x: 204, y: 15 },
    ],
    goalTileX: 220,
    hasBoss: false,
    bossArenaStartTileX: 206,
    stageBossKind: 'boss_scarecrow',
    bossTitle: '晨曦守护者 · 暴走南瓜稻草人',
    bossSubtitle: '跳过镰刀，躲开南瓜落点。它停下来时再反击！',
    pipes,
    spikePipes: [
      { tileX: 60, topTileY: 14, heightTiles: 2, cycleOffset: 0 },
      { tileX: 146, topTileY: 14, heightTiles: 2, cycleOffset: 1.2 },
      { tileX: 190, topTileY: 14, heightTiles: 2, cycleOffset: 0.6 },
    ],
    updrafts: [
      { tileX: 74, topTileY: 9, widthTiles: 3, heightTiles: 7, style: 'wind' },
      { tileX: 184, topTileY: 8, widthTiles: 3, heightTiles: 8, style: 'wind' },
    ],
    movingPlatforms: [
      { startTileX: 68, startTileY: 14, endTileX: 72, endTileY: 14, widthTiles: 3, speed: 1.6, style: 'wood' },
      { startTileX: 152, startTileY: 14, endTileX: 157, endTileY: 11, widthTiles: 3, speed: 1.5, style: 'wood' },
    ],
    switches: [
      {
        tileX: 102,
        tileY: 12,
        label: '农场隐藏木桥展开',
        bridgeTiles: [
          { tx: 108, ty: 15, tile: TileType.OneWayWood },
          { tx: 109, ty: 15, tile: TileType.OneWayWood },
          { tx: 110, ty: 15, tile: TileType.OneWayWood },
          { tx: 111, ty: 15, tile: TileType.OneWayWood },
          { tx: 112, ty: 15, tile: TileType.OneWayWood },
          { tx: 113, ty: 15, tile: TileType.OneWayWood },
          { tx: 114, ty: 15, tile: TileType.OneWayWood },
        ],
      },
    ],
    breakables: [
      { kind: 'barrel', tileX: 13, tileY: 15, drop: 'coins' },
      { kind: 'pumpkin_box', tileX: 38, tileY: 2, drop: 'coins' },
      { kind: 'barrel', tileX: 46, tileY: 14, drop: 'red' },
      { kind: 'pumpkin_box', tileX: 90, tileY: 14, drop: 'glow' },
      { kind: 'barrel', tileX: 133, tileY: 13, drop: 'coins' },
      { kind: 'pumpkin_box', tileX: 178, tileY: 14, drop: 'golden' },
    ],
    weaponPedestals: [
      { weapon: 'slingshot', tileX: 43, tileY: 2 }, // Reward inside Mario Secret Green Pipe!
    ],
    chests: [
      { tileX: 119, tileY: 11, reward: 'totem' },
      { tileX: 191, tileY: 11, reward: 'bundle' },
    ],
    mushrooms: [
      { kind: 'red', tileX: 18, tileY: 12 },
      { kind: 'glow', tileX: 49, tileY: 14 },
      { kind: 'red', tileX: 76, tileY: 15 },
      { kind: 'golden', tileX: 100, tileY: 12 },
      { kind: 'red', tileX: 143, tileY: 11 },
      { kind: 'glow', tileX: 167, tileY: 12 },
    ],
    clues: [{ clueId: 'straw_hat', name: '小井的草帽', tileX: 220, tileY: 15 }],
    enemies: [
      { kind: 'slime_green', tileX: 21, tileY: 15, patrolRadius: 3 },
      { kind: 'slime_green', tileX: 48, tileY: 14, patrolRadius: 4 },
      { kind: 'beetle', tileX: 58, tileY: 12, patrolRadius: 2, isElite: true },
      { kind: 'slime_blue', tileX: 89, tileY: 14, patrolRadius: 4, dropMushroom: 'red' },
      { kind: 'crow', tileX: 105, tileY: 9, patrolRadius: 5 },
      { kind: 'beetle', tileX: 131, tileY: 13, patrolRadius: 4, isElite: true },
      { kind: 'slime_blue', tileX: 144, tileY: 11, patrolRadius: 2 },
      { kind: 'crow', tileX: 159, tileY: 9, patrolRadius: 5 },
      { kind: 'beetle', tileX: 179, tileY: 14, patrolRadius: 4, isElite: true, dropMushroom: 'red' },
      { kind: 'slime_blue', tileX: 195, tileY: 15, patrolRadius: 2, dropMushroom: 'golden' },
      // Stage 1 Boss guarding Xiao Jing's Straw Hat!
      { kind: 'boss_scarecrow', tileX: 215, tileY: 15, dropMushroom: 'red' },
    ],
    // Subtle, organic Jett coaching bubbles in Stage 1!
    tutorials: [
      {
        id: 'move_dash',
        minTileX: 5,
        maxTileX: 12,
        text: '试试移动、跳跃和冲刺。前面的邮箱里有信哦！',
      },
      {
        id: 'combo_pogo',
        minTileX: 15,
        maxTileX: 23,
        text: '连续攻击三次是连击，在空中下劈还可以弹起来！',
      },
      {
        id: 'mario_pipe',
        minTileX: 30,
        maxTileX: 37,
        text: '站上亮亮的绿管道试试，里面藏着一把武器。',
      },
      {
        id: 'spike_pogo',
        minTileX: 55,
        maxTileX: 64,
        text: '尖刺冒出来前会发光。在空中下劈可以借力跳过去！',
      },
      {
        id: 'campfire_rest',
        minTileX: 77,
        maxTileX: 83,
        text: '前面是篝火复活点！点亮后静立烤火回血，我也来揣手手～',
      },
    ],
    props: [
      propAt('farmhouse', 1, BASE_GROUND_ROW),
      propAt('mailbox', 8, BASE_GROUND_ROW),
      propAt('sunflower', 10, BASE_GROUND_ROW),
      propAt('sunflower', 11.5, BASE_GROUND_ROW),
      propAt('fence', 15, BASE_GROUND_ROW),
      propAt('tree_oak', 21, BASE_GROUND_ROW),
      propAt('flower_red', 14, BASE_GROUND_ROW, 'front'),
      propAt('tree_oak', 38, BASE_GROUND_ROW),
      propAt('windmill', 46, 15),
      propAt('sunflower', 51, 15),
      propAt('lantern', 78, BASE_GROUND_ROW),
      propAt('tree_oak', 93, 15),
      propAt('fence', 120, BASE_GROUND_ROW),
      propAt('windmill', 130, 14),
      propAt('sunflower', 136, 14),
      propAt('lantern', 160, BASE_GROUND_ROW),
      propAt('tree_oak', 176, 15),
      propAt('lantern', 206, BASE_GROUND_ROW),
      propAt('fence', 207, BASE_GROUND_ROW),
      propAt('fence', 208.4, BASE_GROUND_ROW),
      propAt('sunflower', 209.5, BASE_GROUND_ROW),
      propAt('flower_blue', 210, BASE_GROUND_ROW, 'front'),
      propAt('signpost', 218, BASE_GROUND_ROW),
      propAt('sunflower', 221.5, BASE_GROUND_ROW),
      propAt('fence', 223, BASE_GROUND_ROW),
      propAt('fence', 224.4, BASE_GROUND_ROW),
      propAt('lantern', 226, BASE_GROUND_ROW),
    ],
  };
}

// ============================================================
// 第 2 关 · 盛夏海滩码头 (Summer Beach Pier — 236 tiles!)
// ============================================================
function buildLevel2Dock(): LevelDefinition {
  const width = 236;
  const tiles = createEmptyGrid(width, LEVEL_HEIGHT_TILES);
  fillRect(tiles, 0, BASE_GROUND_ROW, width - 1, LEVEL_HEIGHT_TILES - 1, TileType.Ground);

  // Wide sparkling ocean channels crossed via pier bridges & moving rafts!
  addHazardLiquid(tiles, 22, 30, TileType.Water);
  addHazardLiquid(tiles, 56, 66, TileType.Water);
  addHazardLiquid(tiles, 102, 112, TileType.Water); // Switch unlocks Lighthouse Drawbridge!
  addHazardLiquid(tiles, 150, 160, TileType.Water);
  addHazardLiquid(tiles, 194, 204, TileType.Water);

  // Wooden pier boardwalks & upper decks
  addPlatform(tiles, 22, 26, 15, TileType.OneWayWood);
  addPlatform(tiles, 28, 31, 14, TileType.OneWayWood);
  addPlatform(tiles, 40, 48, 13, TileType.OneWayWood);
  addPlatform(tiles, 72, 80, 13, TileType.OneWayWood);
  addPlatform(tiles, 92, 99, 13, TileType.OneWayWood);
  addPlatform(tiles, 114, 122, 12, TileType.OneWayWood); // Golden Boomerang Pirate Chest!
  addPlatform(tiles, 134, 142, 13, TileType.OneWayWood);
  addPlatform(tiles, 174, 182, 12, TileType.OneWayWood);

  // Secret Lighthouse Sky Deck via Copper Mario Pipe at tile 140
  fillRect(tiles, 132, 3, 152, 3, TileType.Brick);
  const pipes = makePipePair('dock_pipe', 140, BASE_GROUND_ROW, 134, 3, 'copper', '灯塔秘藏阁');

  return {
    index: 1,
    id: 'dock',
    name: '第二关 · 盛夏海滩码头',
    shortName: '盛夏码头',
    subtitle: '碧海灯塔与大钳蟹栈桥',
    biome: 'dock',
    widthTiles: width,
    heightTiles: LEVEL_HEIGHT_TILES,
    tiles,
    spawnTile: { x: 4, y: 14 },
    checkpoints: [
      { x: 84, y: 15 },
      { x: 168, y: 15 },
      { x: 205, y: 15 },
    ],
    goalTileX: 226,
    hasBoss: false,
    bossArenaStartTileX: 207,
    stageBossKind: 'boss_crab',
    bossTitle: '盛夏霸主 · 海盗巨钳蟹船长',
    bossSubtitle: '跳到背后，或把浪打回去掀开钳盾！',
    pipes,
    spikePipes: [
      { tileX: 50, topTileY: 14, heightTiles: 2, cycleOffset: 0.2 },
      { tileX: 128, topTileY: 14, heightTiles: 2, cycleOffset: 1.5 },
      { tileX: 186, topTileY: 14, heightTiles: 2, cycleOffset: 0.9 },
    ],
    updrafts: [
      { tileX: 36, topTileY: 8, widthTiles: 3, heightTiles: 8, style: 'wind' },
      { tileX: 162, topTileY: 8, widthTiles: 3, heightTiles: 8, style: 'wind' },
    ],
    movingPlatforms: [
      { startTileX: 57, startTileY: 15, endTileX: 64, endTileY: 13, widthTiles: 4, speed: 1.5, style: 'raft' },
      { startTileX: 151, startTileY: 15, endTileX: 158, endTileY: 14, widthTiles: 4, speed: 1.7, style: 'raft' },
      { startTileX: 195, startTileY: 15, endTileX: 202, endTileY: 12, widthTiles: 4, speed: 1.6, style: 'raft' },
    ],
    switches: [
      {
        tileX: 95,
        tileY: 12,
        label: '灯塔海盗吊桥降下',
        bridgeTiles: Array.from({ length: 11 }, (_, i) => ({
          tx: 102 + i,
          ty: 14,
          tile: TileType.OneWayWood,
        })),
      },
    ],
    breakables: [
      { kind: 'crate', tileX: 15, tileY: 15, drop: 'coins' },
      { kind: 'crate', tileX: 43, tileY: 12, drop: 'red' },
      { kind: 'crate', tileX: 76, tileY: 12, drop: 'glow' },
      { kind: 'crate', tileX: 142, tileY: 2, drop: 'golden' },
      { kind: 'crate', tileX: 178, tileY: 11, drop: 'coins' },
    ],
    weaponPedestals: [],
    chests: [
      { tileX: 117, tileY: 11, reward: 'weapon', weaponReward: 'boomerang' },
      { tileX: 147, tileY: 2, reward: 'totem' },
    ],
    mushrooms: [
      { kind: 'glow', tileX: 18, tileY: 15 },
      { kind: 'red', tileX: 45, tileY: 12 },
      { kind: 'golden', tileX: 78, tileY: 12 },
      { kind: 'red', tileX: 120, tileY: 11 },
      { kind: 'glow', tileX: 137, tileY: 12 },
      { kind: 'red', tileX: 176, tileY: 11 },
    ],
    clues: [{ clueId: 'shell_whistle', name: '小井的贝壳口哨', tileX: 226, tileY: 15 }],
    enemies: [
      { kind: 'crab', tileX: 17, tileY: 15, patrolRadius: 4 },
      { kind: 'crow', tileX: 28, tileY: 10, patrolRadius: 6 },
      { kind: 'crab', tileX: 44, tileY: 12, patrolRadius: 3, isElite: true },
      { kind: 'slime_blue', tileX: 74, tileY: 15, patrolRadius: 4 },
      { kind: 'crow', tileX: 96, tileY: 9, patrolRadius: 6 },
      { kind: 'crab', tileX: 118, tileY: 15, patrolRadius: 4, isElite: true, dropMushroom: 'red' },
      { kind: 'crab', tileX: 145, tileY: 15, patrolRadius: 4 },
      { kind: 'crow', tileX: 156, tileY: 9, patrolRadius: 6 },
      { kind: 'slime_blue', tileX: 177, tileY: 15, patrolRadius: 4, dropMushroom: 'glow' },
      { kind: 'crab', tileX: 190, tileY: 15, patrolRadius: 2, isElite: true, dropMushroom: 'red' },
      { kind: 'boss_crab', tileX: 221, tileY: 15, dropMushroom: 'red' },
    ],
    tutorials: [
      {
        id: 'dock_raft',
        minTileX: 49,
        maxTileX: 55,
        text: '等木筏漂近再跳上去，站稳了它会带你往前。',
      },
      {
        id: 'dock_drawbridge',
        minTileX: 88,
        maxTileX: 96,
        text: '上面的机关能放下吊桥。桥对面还有个海盗宝箱！',
      },
      {
        id: 'dock_captain',
        minTileX: 199,
        maxTileX: 206,
        text: '船长用钳子挡正面。跳到它背后，或者挥剑把浪打回去！',
      },
    ],
    props: [
      propAt('palm_tree', 2, BASE_GROUND_ROW),
      propAt('seashell', 9, BASE_GROUND_ROW, 'front'),
      propAt('lantern', 12, BASE_GROUND_ROW),
      propAt('pier_railing', 18, BASE_GROUND_ROW),
      propAt('palm_tree', 33, BASE_GROUND_ROW),
      propAt('lighthouse', 68, BASE_GROUND_ROW),
      propAt('palm_tree', 88, BASE_GROUND_ROW),
      propAt('seashell', 92, BASE_GROUND_ROW, 'front'),
      propAt('lighthouse', 122, BASE_GROUND_ROW),
      propAt('palm_tree', 146, BASE_GROUND_ROW),
      propAt('lantern', 166, BASE_GROUND_ROW),
      propAt('palm_tree', 180, BASE_GROUND_ROW),
      propAt('lighthouse', 206, BASE_GROUND_ROW),
      propAt('pier_railing', 210, BASE_GROUND_ROW),
      propAt('pier_railing', 214, BASE_GROUND_ROW),
      propAt('seashell', 220, BASE_GROUND_ROW, 'front'),
      propAt('pier_railing', 229, BASE_GROUND_ROW),
    ],
  };
}

// ============================================================
// 第 3 关 · 萤火蘑菇林 (Firefly Mushroom Grove — 240 tiles!)
// ============================================================
function buildLevel3Forest(): LevelDefinition {
  const width = 240;
  const tiles = createEmptyGrid(width, LEVEL_HEIGHT_TILES);
  fillRect(tiles, 0, BASE_GROUND_ROW, width - 1, LEVEL_HEIGHT_TILES - 1, TileType.Ground);

  fillRect(tiles, 34, 15, 44, 21, TileType.Ground);
  fillRect(tiles, 92, 14, 102, 21, TileType.Ground);
  fillRect(tiles, 150, 15, 160, 21, TileType.Ground);

  addHazardLiquid(tiles, 24, 28, TileType.Water);
  addHazardLiquid(tiles, 64, 70, TileType.Water);
  addHazardLiquid(tiles, 126, 134, TileType.Water);
  addHazardLiquid(tiles, 184, 192, TileType.Water);

  // Giant bioluminescent mushroom platforms + Canopy Shrine for Starlight Wand!
  addPlatform(tiles, 16, 22, 13, TileType.OneWayMushroom);
  addPlatform(tiles, 24, 29, 14, TileType.OneWayMushroom);
  addPlatform(tiles, 46, 50, 14, TileType.OneWayMushroom);
  addPlatform(tiles, 48, 56, 12, TileType.OneWayMushroom);
  addPlatform(tiles, 52, 60, 9, TileType.OneWayMushroom);
  addPlatform(tiles, 104, 114, 11, TileType.OneWayMushroom);
  addPlatform(tiles, 106, 111, 9, TileType.OneWayMushroom);
  addPlatform(tiles, 108, 120, 7, TileType.OneWayMushroom); // Starlight Wand Canopy Shrine!
  addPlatform(tiles, 138, 146, 12, TileType.OneWayMushroom);
  addPlatform(tiles, 166, 174, 13, TileType.OneWayMushroom);
  addPlatform(tiles, 196, 206, 12, TileType.OneWayMushroom);
  addPlatform(tiles, 209, 211, 14, TileType.OneWayMushroom);
  addPlatform(tiles, 212, 216, 13, TileType.OneWayMushroom);
  addPlatform(tiles, 218, 220, 13, TileType.OneWayMushroom);
  addPlatform(tiles, 225, 228, 12, TileType.OneWayMushroom);
  addPlatform(tiles, 230, 231, 12, TileType.OneWayMushroom);

  // Secret Canopy Vault via Green Pipe at tile 174
  fillRect(tiles, 166, 3, 186, 3, TileType.Ground);
  const pipes = makePipePair('forest_pipe', 174, BASE_GROUND_ROW, 168, 3, 'green', '荧光树冠密室');

  return {
    index: 2,
    id: 'forest',
    name: '第三关 · 萤火蘑菇林',
    shortName: '萤火蘑菇林',
    subtitle: '微光菌伞与树冠星光神龛',
    biome: 'forest',
    widthTiles: width,
    heightTiles: LEVEL_HEIGHT_TILES,
    tiles,
    spawnTile: { x: 4, y: 14 },
    checkpoints: [
      { x: 84, y: 15 },
      { x: 164, y: 15 },
      { x: 203, y: 15 },
    ],
    goalTileX: 230,
    hasBoss: false,
    bossArenaStartTileX: 205,
    stageBossKind: 'boss_mushroom',
    bossTitle: '林海仙后 · 幻光菌伞女王',
    bossSubtitle: '看孢子扫哪一层，换到安全的高度再追击！',
    pipes,
    spikePipes: [
      { tileX: 46, topTileY: 14, heightTiles: 2, cycleOffset: 0.4 },
      { tileX: 122, topTileY: 14, heightTiles: 2, cycleOffset: 1.1 },
      { tileX: 196, topTileY: 14, heightTiles: 2, cycleOffset: 0.1 },
    ],
    updrafts: [
      { tileX: 102, topTileY: 6, widthTiles: 5, heightTiles: 10, style: 'wind' },
      { tileX: 185, topTileY: 8, widthTiles: 4, heightTiles: 8, style: 'wind' },
    ],
    movingPlatforms: [
      { startTileX: 64, startTileY: 14, endTileX: 69, endTileY: 11, widthTiles: 3, speed: 1.5, style: 'wood' },
      { startTileX: 127, startTileY: 14, endTileX: 133, endTileY: 12, widthTiles: 3, speed: 1.6, style: 'wood' },
    ],
    switches: [
      {
        tileX: 55,
        tileY: 8,
        label: '林间菌伞秘桥出现',
        bridgeTiles: Array.from({ length: 8 }, (_, i) => ({
          tx: 64 + i,
          ty: 13,
          tile: TileType.OneWayMushroom,
        })),
      },
    ],
    breakables: [
      { kind: 'barrel', tileX: 19, tileY: 12, drop: 'coins' },
      { kind: 'barrel', tileX: 39, tileY: 14, drop: 'glow' },
      { kind: 'barrel', tileX: 142, tileY: 11, drop: 'red' },
      { kind: 'barrel', tileX: 178, tileY: 2, drop: 'golden' },
    ],
    weaponPedestals: [
      { weapon: 'wand', tileX: 114, tileY: 6 }, // Starlight Wand atop the glowing canopy!
    ],
    chests: [
      { tileX: 182, tileY: 2, reward: 'totem' },
    ],
    mushrooms: [
      { kind: 'glow', tileX: 18, tileY: 12 },
      { kind: 'red', tileX: 51, tileY: 11 },
      { kind: 'golden', tileX: 97, tileY: 13 },
      { kind: 'red', tileX: 111, tileY: 6 },
      { kind: 'glow', tileX: 140, tileY: 11 },
      { kind: 'golden', tileX: 201, tileY: 11 },
    ],
    clues: [{ clueId: 'star_lantern', name: '小井的星露提灯', tileX: 230, tileY: 15 }],
    enemies: [
      { kind: 'slime_blue', tileX: 20, tileY: 15, patrolRadius: 4 },
      { kind: 'shroomling', tileX: 38, tileY: 14, patrolRadius: 3 },
      { kind: 'crow', tileX: 54, tileY: 7, patrolRadius: 6 },
      { kind: 'beetle', tileX: 76, tileY: 15, patrolRadius: 4, isElite: true },
      { kind: 'shroomling', tileX: 96, tileY: 13, patrolRadius: 3, dropMushroom: 'red' },
      { kind: 'crow', tileX: 118, tileY: 7, patrolRadius: 5 },
      { kind: 'slime_blue', tileX: 141, tileY: 15, patrolRadius: 4 },
      { kind: 'shroomling', tileX: 155, tileY: 14, patrolRadius: 3, isElite: true },
      { kind: 'crow', tileX: 190, tileY: 8, patrolRadius: 6 },
      { kind: 'shroomling', tileX: 199, tileY: 15, patrolRadius: 2 },
      // Stage 3 Boss: Glowing Mushroom Queen!
      { kind: 'boss_mushroom', tileX: 224, tileY: 10, dropMushroom: 'red' },
    ],
    tutorials: [
      {
        id: 'forest_bridge',
        minTileX: 42,
        maxTileX: 51,
        text: '踩上低菌伞，再往上跳。树上那个开关能让桥长出来！',
      },
      {
        id: 'forest_wand',
        minTileX: 96,
        maxTileX: 105,
        text: '萤火在往上飞。跟着气流和发光的菌伞，树顶有把星光魔杖。',
      },
      {
        id: 'forest_queen',
        minTileX: 199,
        maxTileX: 204,
        text: '女王的孢子一次只扫一层。看清是地面还是高处，再换一层躲。',
      },
    ],
    props: [
      propAt('lantern', 3, BASE_GROUND_ROW),
      propAt('tree_pine', 7, BASE_GROUND_ROW),
      propAt('giant_mushroom_bg', 13, BASE_GROUND_ROW),
      propAt('tree_pine', 31, BASE_GROUND_ROW),
      propAt('giant_mushroom_bg', 41, 15),
      propAt('firefly_lantern', 47, 14),
      propAt('firefly_lantern', 53, 9),
      propAt('lantern', 82, BASE_GROUND_ROW),
      propAt('giant_mushroom_bg', 94, 14),
      propAt('firefly_lantern', 103, BASE_GROUND_ROW),
      propAt('firefly_lantern', 105, 11),
      propAt('firefly_lantern', 108, 9),
      propAt('firefly_lantern', 115.5, 7),
      propAt('tree_pine', 120, BASE_GROUND_ROW),
      propAt('giant_mushroom_bg', 152, 15),
      propAt('lantern', 162, BASE_GROUND_ROW),
      propAt('tree_pine', 208, BASE_GROUND_ROW),
      propAt('giant_mushroom_bg', 222, BASE_GROUND_ROW),
      propAt('firefly_lantern', 211, BASE_GROUND_ROW),
      propAt('firefly_lantern', 214, 13),
      propAt('firefly_lantern', 219, 13),
      propAt('firefly_lantern', 225, 12),
      propAt('firefly_lantern', 231, 12),
    ],
  };
}

// ============================================================
// 第 4 关 · 星露晶石矿洞 (Crystal Mine + Rock Golem Mini-Boss — 244 tiles!)
// ============================================================
function buildLevel4Mine(): LevelDefinition {
  const width = 244;
  const tiles = createEmptyGrid(width, LEVEL_HEIGHT_TILES);
  fillRect(tiles, 0, BASE_GROUND_ROW, width - 1, LEVEL_HEIGHT_TILES - 1, TileType.Brick);

  fillRect(tiles, 40, 15, 50, 21, TileType.Brick);
  fillRect(tiles, 102, 14, 114, 21, TileType.Brick);

  addHazardLiquid(tiles, 24, 30, TileType.Water);
  addHazardLiquid(tiles, 66, 74, TileType.Water);
  addHazardLiquid(tiles, 130, 140, TileType.Water);

  addPlatform(tiles, 16, 22, 13, TileType.OneWayWood);
  addPlatform(tiles, 54, 62, 12, TileType.OneWayWood);
  addPlatform(tiles, 88, 96, 13, TileType.OneWayWood);
  addPlatform(tiles, 116, 124, 11, TileType.OneWayWood);
  addPlatform(tiles, 146, 154, 12, TileType.OneWayWood);
  // Raised ledges let players jump over the guardian's ground-level boulder.
  addPlatform(tiles, 184, 192, 12, TileType.OneWayWood);
  addPlatform(tiles, 206, 214, 12, TileType.OneWayWood);

  // Secret Crystal Cavern via Stone Mario Pipe at tile 92
  fillRect(tiles, 84, 3, 104, 3, TileType.Brick);
  const pipes = makePipePair('mine_pipe', 92, BASE_GROUND_ROW, 86, 3, 'stone', '地下晶石宝库');

  return {
    index: 3,
    id: 'mine',
    name: '第四关 · 星露晶石矿洞',
    shortName: '晶石矿洞',
    subtitle: '矿车滑轨与岩石傀儡守护者',
    biome: 'mine',
    widthTiles: width,
    heightTiles: LEVEL_HEIGHT_TILES,
    tiles,
    spawnTile: { x: 4, y: 14 },
    checkpoints: [
      { x: 80, y: 15 },
      { x: 168, y: 15 },
      { x: 188, y: 15 },
    ],
    goalTileX: 234,
    hasBoss: false,
    bossArenaStartTileX: 190,
    stageBossKind: 'rock_golem',
    bossTitle: '矿洞领主 · 晶石岩石傀儡·觉醒',
    bossSubtitle: '把它引到发光的裂晶旁，等标记亮起再躲开！',
    pipes,
    spikePipes: [
      { tileX: 52, topTileY: 14, heightTiles: 2, cycleOffset: 0 },
      { tileX: 126, topTileY: 14, heightTiles: 2, cycleOffset: 1.4 },
      { tileX: 158, topTileY: 14, heightTiles: 2, cycleOffset: 0.7 },
    ],
    updrafts: [
      { tileX: 75, topTileY: 9, widthTiles: 3, heightTiles: 7, style: 'steam' },
      { tileX: 141, topTileY: 8, widthTiles: 3, heightTiles: 8, style: 'steam' },
    ],
    movingPlatforms: [
      { startTileX: 24, startTileY: 15, endTileX: 29, endTileY: 13, widthTiles: 3, speed: 1.7, style: 'minecart' },
      { startTileX: 67, startTileY: 15, endTileX: 73, endTileY: 13, widthTiles: 4, speed: 1.6, style: 'minecart' },
      { startTileX: 131, startTileY: 14, endTileX: 139, endTileY: 12, widthTiles: 4, speed: 1.8, style: 'minecart' },
    ],
    switches: [
      {
        tileX: 108,
        tileY: 13,
        label: '矿洞铁桥连通',
        bridgeTiles: Array.from({ length: 8 }, (_, i) => ({
          tx: 131 + i,
          ty: 15,
          tile: TileType.OneWayWood,
        })),
      },
    ],
    breakables: [
      { kind: 'crystal', tileX: 18, tileY: 12, drop: 'coins' },
      { kind: 'crystal', tileX: 45, tileY: 14, drop: 'red' },
      { kind: 'crystal', tileX: 95, tileY: 2, drop: 'golden' },
      { kind: 'crystal', tileX: 119, tileY: 10, drop: 'glow' },
      { kind: 'crystal', tileX: 150, tileY: 11, drop: 'coins' },
    ],
    weaponPedestals: [],
    chests: [{ tileX: 99, tileY: 2, reward: 'totem' }],
    mushrooms: [
      { kind: 'red', tileX: 20, tileY: 12 },
      { kind: 'glow', tileX: 57, tileY: 11 },
      { kind: 'golden', tileX: 121, tileY: 10 },
      { kind: 'red', tileX: 172, tileY: 15 },
      { kind: 'glow', tileX: 187, tileY: 11 },
    ],
    clues: [{ clueId: 'crystal_notes', name: '小井的水晶笔记', tileX: 234, tileY: 15 }],
    enemies: [
      { kind: 'beetle', tileX: 19, tileY: 15, patrolRadius: 4 },
      { kind: 'slime_blue', tileX: 44, tileY: 14, patrolRadius: 4 },
      { kind: 'crow', tileX: 60, tileY: 8, patrolRadius: 6 },
      { kind: 'shroomling', tileX: 105, tileY: 13, patrolRadius: 3, isElite: true },
      { kind: 'beetle', tileX: 148, tileY: 15, patrolRadius: 4, isElite: true, dropMushroom: 'red' },
      { kind: 'rock_golem', tileX: 200, tileY: 15, dropWeapon: 'hammer', dropMushroom: 'red' },
    ],
    tutorials: [
      {
        id: 'mine_cart',
        minTileX: 18,
        maxTileX: 23,
        text: '等矿车靠近，跳上车斗。它到另一边时再跳上岸！',
      },
      {
        id: 'mine_seam',
        minTileX: 183,
        maxTileX: 189,
        text: '让傀儡瞄准发亮的裂晶，锁定后躲开。它砸中裂晶时会露出晶核！',
      },
    ],
    props: [
      propAt('mine_support', 4, BASE_GROUND_ROW),
      propAt('crystal_cluster', 11, BASE_GROUND_ROW),
      propAt('lantern', 14, BASE_GROUND_ROW),
      propAt('crystal_cluster', 36, BASE_GROUND_ROW),
      propAt('mine_support', 44, 15),
      propAt('crystal_cluster', 84, BASE_GROUND_ROW),
      propAt('mine_support', 106, 14),
      propAt('crystal_cluster', 146, BASE_GROUND_ROW),
      propAt('lantern', 166, BASE_GROUND_ROW),
      propAt('mine_support', 180, BASE_GROUND_ROW),
      propAt('lantern', 189, BASE_GROUND_ROW),
      propAt('crystal_seam', 194, BASE_GROUND_ROW, 'front'),
      propAt('crystal_cluster', 196, BASE_GROUND_ROW),
      propAt('crystal_seam', 210, BASE_GROUND_ROW, 'front'),
      propAt('crystal_cluster', 218, BASE_GROUND_ROW),
      propAt('signpost', 232, BASE_GROUND_ROW),
      propAt('campfire', 237, BASE_GROUND_ROW),
    ],
  };
}

// ============================================================
// 第 5 关 · 熔岩火山口 (Molten Volcano Caldera — 246 tiles!)
// ============================================================
function buildLevel5Volcano(): LevelDefinition {
  const width = 246;
  const tiles = createEmptyGrid(width, LEVEL_HEIGHT_TILES);
  fillRect(tiles, 0, BASE_GROUND_ROW, width - 1, LEVEL_HEIGHT_TILES - 1, TileType.Brick);

  // Bubbling Lava Chasms!
  addHazardLiquid(tiles, 22, 30, TileType.Lava);
  addHazardLiquid(tiles, 54, 66, TileType.Lava);
  addHazardLiquid(tiles, 96, 108, TileType.Lava);
  addHazardLiquid(tiles, 142, 156, TileType.Lava);
  addHazardLiquid(tiles, 192, 204, TileType.Lava);

  // Obsidian walkways & high gauntlets
  addPlatform(tiles, 15, 20, 13, TileType.OneWayWood);
  addPlatform(tiles, 34, 42, 13, TileType.OneWayWood);
  addPlatform(tiles, 44, 47, 15, TileType.OneWayWood);
  addPlatform(tiles, 68, 72, 14, TileType.OneWayWood);
  addPlatform(tiles, 70, 78, 12, TileType.OneWayWood);
  addPlatform(tiles, 112, 136, 13, TileType.OneWayWood); // Mario Spike Pipe Gauntlet!
  addPlatform(tiles, 130, 138, 10, TileType.OneWayWood); // Explosive Pumpkin Cannon Altar!
  addPlatform(tiles, 162, 170, 12, TileType.OneWayWood);

  // Obsidian Secret Vault via Pipe at tile 174
  fillRect(tiles, 166, 3, 186, 3, TileType.Brick);
  const pipes = makePipePair('volc_pipe', 174, BASE_GROUND_ROW, 168, 3, 'obsidian', '火山密藏祭坛');

  return {
    index: 4,
    id: 'volcano',
    name: '第五关 · 熔岩火山口',
    shortName: '熔岩火山',
    subtitle: '沸腾岩浆与尖刺管道试炼',
    biome: 'volcano',
    widthTiles: width,
    heightTiles: LEVEL_HEIGHT_TILES,
    tiles,
    spawnTile: { x: 4, y: 14 },
    checkpoints: [
      { x: 84, y: 15 },
      { x: 168, y: 15 },
      { x: 205, y: 15 },
    ],
    goalTileX: 236,
    hasBoss: false,
    bossArenaStartTileX: 207,
    stageBossKind: 'boss_lava_lizard',
    bossTitle: '熔岩之王 · 烈焰炎魔蜥',
    bossSubtitle: '躲开冲锋，借热气升空，下劈发亮的背甲！',
    pipes,
    // Iconic Mario Spike Pipe Gauntlet!
    spikePipes: [
      { tileX: 46, topTileY: 14, heightTiles: 2, cycleOffset: 0 },
      { tileX: 114, topTileY: 11, heightTiles: 2, cycleOffset: 0 },
      { tileX: 120, topTileY: 11, heightTiles: 2, cycleOffset: 0.9 },
      { tileX: 126, topTileY: 11, heightTiles: 2, cycleOffset: 1.8 },
      { tileX: 184, topTileY: 14, heightTiles: 2, cycleOffset: 0.4 },
    ],
    updrafts: [
      { tileX: 56, topTileY: 8, widthTiles: 4, heightTiles: 8, style: 'heat' },
      { tileX: 146, topTileY: 7, widthTiles: 4, heightTiles: 9, style: 'heat' },
      { tileX: 196, topTileY: 8, widthTiles: 4, heightTiles: 8, style: 'heat' },
      { tileX: 213, topTileY: 10, widthTiles: 3, heightTiles: 6, style: 'heat' },
      { tileX: 228, topTileY: 10, widthTiles: 3, heightTiles: 6, style: 'heat' },
    ],
    movingPlatforms: [
      { startTileX: 23, startTileY: 15, endTileX: 29, endTileY: 13, widthTiles: 4, speed: 1.6, style: 'obsidian' },
      { startTileX: 60, startTileY: 13, endTileX: 66, endTileY: 14, widthTiles: 3, speed: 1.7, style: 'obsidian' },
      { startTileX: 97, startTileY: 15, endTileX: 106, endTileY: 12, widthTiles: 4, speed: 1.8, style: 'obsidian' },
      { startTileX: 151, startTileY: 14, endTileX: 156, endTileY: 12, widthTiles: 3, speed: 1.7, style: 'obsidian' },
    ],
    switches: [
      {
        tileX: 74,
        tileY: 11,
        label: '黑曜石安稳栈桥升起',
        bridgeTiles: Array.from({ length: 10 }, (_, i) => ({
          tx: 97 + i,
          ty: 14,
          tile: TileType.OneWayWood,
        })),
      },
    ],
    breakables: [
      { kind: 'pumpkin_box', tileX: 17, tileY: 12, drop: 'coins' },
      { kind: 'pumpkin_box', tileX: 38, tileY: 12, drop: 'red' },
      { kind: 'pumpkin_box', tileX: 165, tileY: 11, drop: 'golden' },
      { kind: 'pumpkin_box', tileX: 178, tileY: 2, drop: 'glow' },
    ],
    weaponPedestals: [
      { weapon: 'pumpkin', tileX: 134, tileY: 9 }, // Explosive Pumpkin Cannon beyond Spike Gauntlet!
    ],
    chests: [{ tileX: 182, tileY: 2, reward: 'totem' }],
    mushrooms: [
      { kind: 'glow', tileX: 19, tileY: 15 },
      { kind: 'red', tileX: 72, tileY: 11 },
      { kind: 'golden', tileX: 117, tileY: 12 },
      { kind: 'red', tileX: 163, tileY: 11 },
      { kind: 'glow', tileX: 208, tileY: 15 },
    ],
    clues: [{ clueId: 'fire_apron', name: '小井的防火围裙', tileX: 236, tileY: 15 }],
    enemies: [
      { kind: 'lava_slime', tileX: 16, tileY: 15, patrolRadius: 4 },
      { kind: 'lava_slime', tileX: 37, tileY: 15, patrolRadius: 4, isElite: true },
      { kind: 'crow', tileX: 62, tileY: 8, patrolRadius: 6 },
      { kind: 'beetle', tileX: 89, tileY: 15, patrolRadius: 4, isElite: true },
      { kind: 'lava_slime', tileX: 122, tileY: 15, patrolRadius: 5, dropMushroom: 'red' },
      { kind: 'crow', tileX: 148, tileY: 7, patrolRadius: 6 },
      { kind: 'shroomling', tileX: 166, tileY: 11, patrolRadius: 3 },
      { kind: 'lava_slime', tileX: 180, tileY: 15, patrolRadius: 4, isElite: true },
      { kind: 'boss_lava_lizard', tileX: 226, tileY: 15, dropMushroom: 'red' },
    ],
    tutorials: [
      {
        id: 'volcano_spike',
        minTileX: 40,
        maxTileX: 45,
        text: '在地面就能练习。跳到尖刺管上方再下劈，踩中会弹起来。',
      },
      {
        id: 'volcano_heat',
        minTileX: 50,
        maxTileX: 55,
        text: '让热气把你托起来。飞到足够高时往侧面走，离开热气才能落下去。',
      },
      {
        id: 'volcano_bridge',
        minTileX: 68,
        maxTileX: 73,
        text: '从低台跳到上面，踩开关能放下前面的岩浆栈桥。',
      },
      {
        id: 'volcano_lizard',
        minTileX: 202,
        maxTileX: 206,
        text: '炎蜥停下时背甲会发亮。借热气飞到它上方，往下落时下劈！',
      },
    ],
    props: [
      propAt('lava_pillar', 3, BASE_GROUND_ROW),
      propAt('lantern', 12, BASE_GROUND_ROW),
      propAt('lava_pillar', 33, BASE_GROUND_ROW),
      propAt('lava_pillar', 76, BASE_GROUND_ROW),
      propAt('lantern', 82, BASE_GROUND_ROW),
      propAt('lava_pillar', 110, BASE_GROUND_ROW),
      propAt('lava_pillar', 160, BASE_GROUND_ROW),
      propAt('lantern', 166, BASE_GROUND_ROW),
      propAt('lava_pillar', 212, BASE_GROUND_ROW),
      propAt('vent_grate', 213, BASE_GROUND_ROW),
      propAt('lava_pillar', 222, BASE_GROUND_ROW),
      propAt('vent_grate', 228, BASE_GROUND_ROW),
      propAt('signpost', 234, BASE_GROUND_ROW),
      propAt('campfire', 239, BASE_GROUND_ROW),
    ],
  };
}

// ============================================================
// 第 6 关 · 黄昏古遗迹 (Twilight Ancient Ruins + 6-Clue Seal + 3-Phase Boss — 246 tiles!)
// ============================================================
function buildLevel6Ruins(): LevelDefinition {
  const width = 246;
  const tiles = createEmptyGrid(width, LEVEL_HEIGHT_TILES);
  fillRect(tiles, 0, BASE_GROUND_ROW, width - 1, LEVEL_HEIGHT_TILES - 1, TileType.Ground);

  fillRect(tiles, 34, 15, 44, 21, TileType.Brick);
  fillRect(tiles, 92, 14, 102, 21, TileType.Brick);
  fillRect(tiles, 142, 15, 154, 21, TileType.Brick);

  addHazardLiquid(tiles, 22, 28, TileType.Water);
  addHazardLiquid(tiles, 64, 72, TileType.Water);
  addHazardLiquid(tiles, 122, 130, TileType.Water);

  addPlatform(tiles, 15, 20, 13, TileType.OneWayWood);
  addPlatform(tiles, 50, 58, 12, TileType.OneWayWood);
  addPlatform(tiles, 106, 114, 12, TileType.OneWayWood);
  addPlatform(tiles, 158, 170, 13, TileType.OneWayWood); // Clue 6: Lucky Bell!

  // Boss Courtyard Arena (tiles 192..245) — grand multi-tiered stone hall!
  fillRect(tiles, 192, BASE_GROUND_ROW, 245, LEVEL_HEIGHT_TILES - 1, TileType.Brick);
  addPlatform(tiles, 198, 205, 12, TileType.OneWayWood);
  addPlatform(tiles, 222, 229, 12, TileType.OneWayWood);
  addPlatform(tiles, 210, 218, 9, TileType.OneWayWood);

  // Ancient Secret Vault via Stone Pipe at tile 148
  fillRect(tiles, 140, 3, 160, 3, TileType.Brick);
  const pipes = makePipePair('ruins_pipe', 148, BASE_GROUND_ROW, 142, 3, 'stone', '遗迹秘宝殿');

  return {
    index: 5,
    id: 'ruins',
    name: '第六关 · 黄昏古遗迹',
    shortName: '黄昏古遗迹',
    subtitle: '六星封印石碑与三形态史莱姆王',
    biome: 'ruins',
    widthTiles: width,
    heightTiles: LEVEL_HEIGHT_TILES,
    tiles,
    spawnTile: { x: 4, y: 14 },
    checkpoints: [
      { x: 82, y: 15 },
      { x: 181, y: 15 },
      { x: 190, y: 15 },
    ],
    goalTileX: 238,
    hasBoss: true,
    bossArenaStartTileX: 192,
    stageBossKind: 'boss_slime',
    bossTitle: '暗影皇座 · 三形态进化史莱姆王',
    bossSubtitle: '绿冠 → 紫晶荆棘 → 浮空星冠领主！',
    sealPedestalTileX: 188,
    xiaoJingTile: { x: 238, y: 15 },
    pipes,
    spikePipes: [
      { tileX: 46, topTileY: 14, heightTiles: 2, cycleOffset: 0.3 },
      { tileX: 118, topTileY: 14, heightTiles: 2, cycleOffset: 1.3 },
    ],
    updrafts: [
      { tileX: 73, topTileY: 8, widthTiles: 3, heightTiles: 8, style: 'wind' },
      { tileX: 132, topTileY: 8, widthTiles: 3, heightTiles: 8, style: 'wind' },
    ],
    movingPlatforms: [
      { startTileX: 22, startTileY: 15, endTileX: 28, endTileY: 13, widthTiles: 3, speed: 1.6, style: 'obsidian' },
      { startTileX: 64, startTileY: 14, endTileX: 71, endTileY: 12, widthTiles: 4, speed: 1.6, style: 'obsidian' },
      { startTileX: 123, startTileY: 14, endTileX: 129, endTileY: 12, widthTiles: 3, speed: 1.7, style: 'obsidian' },
    ],
    switches: [
      {
        tileX: 54,
        tileY: 11,
        label: '遗迹石桥浮现',
        bridgeTiles: Array.from({ length: 8 }, (_, i) => ({
          tx: 64 + i,
          ty: 15,
          tile: TileType.OneWayWood,
        })),
      },
    ],
    breakables: [
      { kind: 'crate', tileX: 17, tileY: 12, drop: 'coins' },
      { kind: 'crystal', tileX: 96, tileY: 13, drop: 'red' },
      { kind: 'pumpkin_box', tileX: 151, tileY: 2, drop: 'golden' },
    ],
    // Pre-Boss Armory racks so player can tailor their dream 2-weapon combo!
    weaponPedestals: [
      { weapon: 'wand', tileX: 174, tileY: 15 },
      { weapon: 'hammer', tileX: 178, tileY: 15 },
    ],
    chests: [{ tileX: 156, tileY: 2, reward: 'totem' }],
    mushrooms: [
      { kind: 'red', tileX: 18, tileY: 12 },
      { kind: 'glow', tileX: 52, tileY: 11 },
      { kind: 'golden', tileX: 110, tileY: 11 },
      { kind: 'red', tileX: 184, tileY: 15 },
      // Boss Arena supplies
      { kind: 'red', tileX: 201, tileY: 11 },
      { kind: 'glow', tileX: 214, tileY: 8 },
      { kind: 'golden', tileX: 225, tileY: 11 },
    ],
    clues: [{ clueId: 'lucky_bell', name: '小井的幸运铃铛', tileX: 164, tileY: 12 }],
    enemies: [
      { kind: 'beetle', tileX: 18, tileY: 15, patrolRadius: 4 },
      { kind: 'slime_blue', tileX: 38, tileY: 14, patrolRadius: 4 },
      { kind: 'crow', tileX: 58, tileY: 8, patrolRadius: 6 },
      { kind: 'shroomling', tileX: 95, tileY: 13, patrolRadius: 3, isElite: true },
      { kind: 'lava_slime', tileX: 110, tileY: 15, patrolRadius: 4, isElite: true, dropMushroom: 'red' },
      { kind: 'crow', tileX: 138, tileY: 8, patrolRadius: 5 },
      { kind: 'beetle', tileX: 162, tileY: 15, patrolRadius: 4, isElite: true, dropMushroom: 'golden' },
      // 3-Phase Final Boss!
      { kind: 'boss_slime', tileX: 220, tileY: 15 },
    ],
    props: [
      propAt('ruin_arch', 2, BASE_GROUND_ROW),
      propAt('lantern', 8, BASE_GROUND_ROW),
      propAt('ruin_pillar', 16, BASE_GROUND_ROW),
      propAt('ruin_arch', 36, 15),
      propAt('lantern', 80, BASE_GROUND_ROW),
      propAt('ruin_arch', 94, 14),
      propAt('ruin_pillar', 144, 15),
      propAt('lantern', 180, BASE_GROUND_ROW),
      // Boss Hall Grandeur
      propAt('ruin_arch', 194, BASE_GROUND_ROW),
      propAt('lantern', 197, BASE_GROUND_ROW),
      propAt('ruin_pillar', 208, BASE_GROUND_ROW),
      propAt('ruin_pillar', 222, BASE_GROUND_ROW),
      propAt('lantern', 235, BASE_GROUND_ROW),
      propAt('ruin_arch', 236, BASE_GROUND_ROW),
    ],
  };
}

export const ALL_LEVELS: LevelDefinition[] = [
  buildLevel1Farm(),
  buildLevel2Dock(),
  buildLevel3Forest(),
  buildLevel4Mine(),
  buildLevel5Volcano(),
  buildLevel6Ruins(),
];

export function getAdventureResumeIndex(clues: readonly ClueId[], rescued: boolean): number | null {
  const firstMissing = ALL_LEVELS.findIndex((level) => level.clues.some((clue) => !clues.includes(clue.clueId)));
  if (firstMissing >= 0) return firstMissing;
  return rescued ? null : ALL_LEVELS.length - 1;
}

export function getAdventureCheckpoint(save: SaveData): AdventureCheckpoint | undefined {
  const checkpoint = save.campfireCheckpoint;
  if (!checkpoint) return undefined;

  // Runtime entity IDs can change when a level is edited. Only accept a campfire on the current map.
  const level = ALL_LEVELS.find((candidate) => candidate.index === checkpoint.levelIndex);
  if (!level?.checkpoints.some(({ x, y }) => x === checkpoint.tileX && y === checkpoint.tileY)) {
    return undefined;
  }
  // A campfire past the final seal is only reachable after collecting all clues.
  if (level.sealPedestalTileX !== undefined && checkpoint.tileX > level.sealPedestalTileX &&
      !ALL_CLUE_IDS.every((clue) => save.clues.includes(clue))) {
    return undefined;
  }
  return checkpoint;
}

export function getLevelDefinition(index: number): LevelDefinition {
  const clamped = Math.max(0, Math.min(ALL_LEVELS.length - 1, index));
  return ALL_LEVELS[clamped];
}
