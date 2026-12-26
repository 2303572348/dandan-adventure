import { TILE_SIZE, TileType, type BiomeId, type LevelDefinition, type PropKind } from './types';

// [centre column, landing row, width]. Each ringing point has a permanent
// landing. A late jump, a missed lift or a lost raft can never strand a run.
type Ledge = readonly [number, number, number];
type Lift = readonly [number, number, number, number, number, number];
interface Route {
  biome: BiomeId;
  title: string;
  difficulty: string;
  hint: string;
  landmarks: readonly [PropKind, PropKind];
  medals: readonly [number, number, number];
  bells: readonly Ledge[];
  shelves: readonly Ledge[];
  lifts?: readonly Lift[];
  vents?: readonly (readonly [column: number, top: number, width: number])[];
}

export const TRIALS: readonly Route[] = [
  {
    biome: 'farm', title: '追着麦浪跑', difficulty: '入门', landmarks: ['sunflower', 'windmill'],
    hint: '长按跳得更高，空中再跳一次，Jett 会接住你。', medals: [7.5, 10, 16],
    bells: [[9,14,7],[17,12,7],[25,10,7],[34,13,7],[43,11,7],[52,8,7],[62,12,9],[72,10,9]],
    shelves: [[13,15,3],[21,14,3],[29,14,3],[39,15,3],[48,14,5],[57,13,3],[67,14,3]],
  },
  {
    biome: 'dock', title: '浪尖的汽笛', difficulty: '轻快', landmarks: ['palm_tree', 'lighthouse'],
    hint: '踩木筏最稳。想更快，就在半空冲过水面。', medals: [9.5, 13, 21],
    bells: [[11,13,7],[23,11,5],[34,14,5],[45,12,5],[58,9,5],[70,12,5],[82,14,5],[94,11,7]],
    shelves: [[8,15,3],[28,15,3],[50,14,3],[75,15,3],[89,15,3]],
    lifts: [[14,14,18,14,4,2.3],[36,15,41,14,4,2],[51,12,54,11,3,2.5],[61,13,66,13,4,1.8],[85,14,89,13,3,2]],
  },
  {
    biome: 'forest', title: '蘑菇伞上的信', difficulty: '进阶', landmarks: ['giant_mushroom_bg', 'firefly_lantern'],
    hint: '先向高处接力跳，站在菇伞上按下可快速落下。', medals: [10, 15, 24],
    bells: [[10,12,5],[19,7,5],[28,10,3],[36,15,5],[46,11,5],[55,6,3],[67,9,5],[78,14,5],[88,10,5],[98,7,7]],
    shelves: [[14,10,3],[24,13,3],[33,13,3],[42,13,3],[51,9,3],[62,12,3],[72,14,3],[83,12,3],[93,10,3]],
    vents: [[15,8,2],[51,7,2]],
  },
  {
    biome: 'mine', title: '星轨末班车', difficulty: '进阶', landmarks: ['crystal_cluster', 'mine_support'],
    hint: '等矿车靠近再跳，或在最高点冲刺，直奔对岸。', medals: [12, 17, 28],
    bells: [[10,14,5],[24,12,5],[37,9,3],[50,13,5],[65,11,3],[78,7,3],[92,12,5],[104,14,5],[119,11,7]],
    shelves: [[31,14,3],[58,15,3],[71,12,3],[98,15,3],[113,14,3]],
    lifts: [[13,14,19,13,4,2.5],[26,13,32,10,4,2.9],[40,12,45,14,4,1.9],[53,12,61,12,3,2.6],
      [67,12,73,8,4,2.35],[81,9,88,12,3,2.8],[106,13,114,12,4,2.3]],
  },
  {
    biome: 'volcano', title: '上升的火羽', difficulty: '挑战', landmarks: ['vent_grate', 'lava_pillar'],
    hint: '按住跳跃借热风上升，在风口顶端向前冲刺。', medals: [14, 21, 32],
    bells: [[11,12,5],[22,6,3],[35,12,5],[48,7,3],[61,14,5],[74,8,3],[86,11,3],[98,6,3],[113,13,5],[126,8,5],[138,11,7]],
    shelves: [[16,14,3],[29,12,3],[41,13,3],[54,13,3],[67,15,3],[80,13,3],[91,13,3],[106,14,3],[119,14,3],[132,13,3]],
    vents: [[15,6,4],[39,7,5],[65,7,5],[90,6,4],[117,7,5]],
  },
  {
    biome: 'ruins', title: '归途的星河', difficulty: '大师', landmarks: ['ruin_pillar', 'ruin_arch'],
    hint: '响铃会补满接力跳和冲刺。连起每一跳，穿过星河。', medals: [16, 23, 36],
    bells: [[11,12,5],[23,8,3],[37,11,3],[49,6,3],[63,12,3],[78,10,3],[91,14,3],[103,9,3],[116,6,3],[131,12,3],[144,8,3],[158,11,7]],
    shelves: [[17,12,3],[31,14,3],[43,10,3],[56,14,3],[70,14,3],[85,15,3],[97,13,3],[110,10,3],[125,14,3],[139,12,3],[151,13,3]],
    lifts: [[25,12,31,10,3,2.5],[66,13,73,11,3,2.8],[118,10,125,11,3,2.1],[146,10,152,10,3,2.8]],
    vents: [[41,7,3],[96,9,3],[136,8,3]],
  },
];

export function gatePosition([column, floor]: Ledge) {
  return { x: (column + .5) * TILE_SIZE, y: floor * TILE_SIZE - 22 };
}

export function buildTrialLevel(course: number): LevelDefinition {
  const route = TRIALS[course];
  if (!route) throw new RangeError('未知风铃赛道');
  const { biome, bells, shelves, lifts = [], vents = [], title, landmarks } = route;
  const finish = bells[bells.length - 1];
  const width = finish[0] + 9;
  const tiles: TileType[][] = Array.from({ length: 19 }, (_, y) =>
    Array<TileType>(width).fill(y < 17 ? TileType.Air : biome === 'volcano' ? TileType.Lava : TileType.Water));
  for (let row = 14; row < tiles.length; row++) tiles[row].fill(TileType.Ground, 0, 8);
  for (const [x, y, w] of [...shelves, ...bells]) {
    const start = x - Math.floor(w / 2);
    for (let col = start; col < start + w; col++) {
      if (tiles[y][col] === TileType.Air) tiles[y][col] = biome === 'forest' ? TileType.OneWayMushroom : TileType.OneWayWood;
    }
  }
  for (let row = finish[1]; row < tiles.length; row++) tiles[row].fill(TileType.Ground, finish[0] + 2);
  return {
    id: `chase-${biome}`, index: course, name: title, shortName: title, subtitle: route.hint, biome,
    widthTiles: width, heightTiles: tiles.length, tiles, spawnTile: { x: 3, y: 12 }, goalTileX: finish[0],
    hasBoss: false, checkpoints: [], enemies: [], mushrooms: [], chests: [], weaponPedestals: [], clues: [],
    pipes: [], spikePipes: [], switches: [], breakables: [],
    movingPlatforms: lifts.map(([startTileX, startTileY, endTileX, endTileY, widthTiles, speed]) =>
      ({ startTileX, startTileY, endTileX, endTileY, widthTiles, speed,
        style: biome === 'mine' ? 'minecart' : biome === 'dock' ? 'raft' : 'obsidian' })),
    updrafts: vents.map(([tileX, topTileY, widthTiles]) => ({
      tileX, topTileY, widthTiles, heightTiles: 17 - topTileY, style: biome === 'volcano' ? 'heat' : 'wind',
    })),
    props: [
      { kind: landmarks[0], x: TILE_SIZE, y: 14 * TILE_SIZE, layer: 'back' },
      { kind: landmarks[1], x: (finish[0] + 4) * TILE_SIZE, y: finish[1] * TILE_SIZE, layer: 'back' },
    ],
  };
}
