import {
  BiomeId,
  CustomLevelData,
  EnemyKind,
  LevelDefinition,
  TILE_SIZE,
  TileType,
  Vec2,
  WarpPipe,
} from './types';

export type EditorBrush =
  | 'erase'
  | 'ground'
  | 'brick'
  | 'wood'
  | 'mushroom_plat'
  | 'water'
  | 'lava'
  | 'spawn'
  | 'goal'
  | 'checkpoint'
  | 'pipe'
  | 'spike_pipe'
  | 'chest'
  | 'weapon_ped'
  | 'mush_red'
  | 'mush_glow'
  | 'mush_golden'
  | 'slime_green'
  | 'crab'
  | 'crow'
  | 'rock_golem'
  | 'boss_scarecrow'
  | 'boss_crab'
  | 'boss_lava_lizard';

export interface EditorBrushMeta {
  id: EditorBrush;
  label: string;
  color: string;
  group: 'tile' | 'mech' | 'entity';
}

export const EDITOR_BRUSHES: EditorBrushMeta[] = [
  { id: 'ground', label: '草地砖', color: '#6ec44d', group: 'tile' },
  { id: 'brick', label: '石砖块', color: '#8f847c', group: 'tile' },
  { id: 'wood', label: '木平台', color: '#c88340', group: 'tile' },
  { id: 'mushroom_plat', label: '菌伞台', color: '#8b68d4', group: 'tile' },
  { id: 'water', label: '水流', color: '#5ac2e8', group: 'tile' },
  { id: 'lava', label: '岩浆', color: '#ff6b24', group: 'tile' },
  { id: 'erase', label: '橡皮擦', color: '#d97a7a', group: 'tile' },
  { id: 'spawn', label: '出生点', color: '#fff3a3', group: 'mech' },
  { id: 'goal', label: '线索终点', color: '#ffe14d', group: 'mech' },
  { id: 'checkpoint', label: '篝火点', color: '#ff9d2e', group: 'mech' },
  { id: 'pipe', label: '绿管道', color: '#4ec447', group: 'mech' },
  { id: 'spike_pipe', label: '尖刺管', color: '#c93842', group: 'mech' },
  { id: 'chest', label: '宝箱', color: '#d99a36', group: 'mech' },
  { id: 'weapon_ped', label: '武器台', color: '#7ef2ff', group: 'mech' },
  { id: 'mush_red', label: '红蘑菇', color: '#e34848', group: 'entity' },
  { id: 'mush_glow', label: '蓝蘑菇', color: '#68e2ff', group: 'entity' },
  { id: 'mush_golden', label: '金蘑菇', color: '#ffd84d', group: 'entity' },
  { id: 'slime_green', label: '史莱姆', color: '#7be058', group: 'entity' },
  { id: 'crab', label: '大钳蟹', color: '#eb5e40', group: 'entity' },
  { id: 'crow', label: '乌鸦', color: '#5c5875', group: 'entity' },
  { id: 'rock_golem', label: '石傀儡', color: '#60b8d9', group: 'entity' },
  { id: 'boss_scarecrow', label: '稻草人王', color: '#f28b30', group: 'entity' },
  { id: 'boss_crab', label: '巨蟹船长', color: '#e84338', group: 'entity' },
  { id: 'boss_lava_lizard', label: '熔岩炎蜥', color: '#ff521a', group: 'entity' },
];

export interface EditorState {
  data: CustomLevelData;
  brush: EditorBrush;
  scrollTileX: number;
  pendingPipeStart: Vec2 | null;
  statusMessage: string;
  statusTimer: number;
  weaponCycleIndex: number;
}

const EDITOR_W = 84;
const EDITOR_H = 22;
const EDITOR_WEAPONS = ['slingshot', 'boomerang', 'wand', 'hammer', 'pumpkin'] as const;

export function createBlankCustomLevel(
  name = '我的星露大冒险',
  biome: BiomeId = 'farm'
): CustomLevelData {
  const tiles: number[][] = Array.from({ length: EDITOR_H }, () =>
    Array.from({ length: EDITOR_W }, () => TileType.Air)
  );
  for (let y = 16; y < EDITOR_H; y++) {
    for (let x = 0; x < EDITOR_W; x++) {
      tiles[y][x] = TileType.Ground;
    }
  }
  return {
    name,
    biome,
    widthTiles: EDITOR_W,
    heightTiles: EDITOR_H,
    tiles,
    spawnTile: { x: 4, y: 14 },
    goalTile: { x: 76, y: 15 },
    checkpoints: [{ x: 40, y: 15 }],
    pipes: [],
    spikePipes: [],
    chests: [{ tx: 22, ty: 12, reward: 'totem' }],
    weaponPedestals: [{ tx: 14, ty: 15, weapon: 'boomerang' }],
    mushrooms: [
      { tx: 10, ty: 15, kind: 'glow' },
      { tx: 44, ty: 15, kind: 'golden' },
    ],
    enemies: [
      { tx: 28, ty: 15, kind: 'slime_green' },
      { tx: 54, ty: 15, kind: 'crab' },
    ],
  };
}

export function createSamplePogoLevel(): CustomLevelData {
  const lvl = createBlankCustomLevel('官方范例：马里奥下劈试炼', 'dock');
  // Create ocean gap with platforms & spike pipes to pogo across!
  for (let x = 18; x <= 38; x++) {
    lvl.tiles[16][x] = TileType.Air;
    for (let y = 17; y < EDITOR_H; y++) lvl.tiles[y][x] = TileType.Water;
  }
  for (let x = 10; x <= 15; x++) lvl.tiles[13][x] = TileType.OneWayWood;
  for (let x = 44; x <= 56; x++) lvl.tiles[12][x] = TileType.OneWayWood;
  // Sky secret vault!
  for (let x = 22; x <= 34; x++) lvl.tiles[4][x] = TileType.Ground;
  lvl.pipes = [{ tx1: 12, ty1: 16, tx2: 24, ty2: 4 }];
  lvl.spikePipes = [
    { tx: 22, ty: 14 },
    { tx: 28, ty: 14 },
    { tx: 34, ty: 14 },
  ];
  lvl.chests = [{ tx: 31, ty: 3, reward: 'totem' }];
  lvl.weaponPedestals = [
    { tx: 8, ty: 15, weapon: 'boomerang' },
    { tx: 28, ty: 3, weapon: 'pumpkin' },
  ];
  lvl.enemies = [
    { tx: 46, ty: 15, kind: 'crab' },
    { tx: 52, ty: 9, kind: 'crow' },
    { tx: 66, ty: 15, kind: 'boss_crab' },
  ];
  return lvl;
}

export function createSampleBossBrawlLevel(): CustomLevelData {
  const lvl = createBlankCustomLevel('官方范例：火山双王大乱斗', 'volcano');
  for (let y = 16; y < EDITOR_H; y++) {
    for (let x = 0; x < EDITOR_W; x++) lvl.tiles[y][x] = TileType.Brick;
  }
  for (let x = 16; x <= 22; x++) lvl.tiles[12][x] = TileType.OneWayWood;
  for (let x = 32; x <= 40; x++) lvl.tiles[10][x] = TileType.OneWayWood;
  for (let x = 52; x <= 60; x++) lvl.tiles[12][x] = TileType.OneWayWood;
  lvl.weaponPedestals = [
    { tx: 8, ty: 15, weapon: 'hammer' },
    { tx: 11, ty: 15, weapon: 'wand' },
  ];
  lvl.mushrooms = [
    { tx: 18, ty: 11, kind: 'golden' },
    { tx: 35, ty: 9, kind: 'glow' },
    { tx: 55, ty: 11, kind: 'red' },
  ];
  lvl.enemies = [
    { tx: 38, ty: 15, kind: 'boss_scarecrow' },
    { tx: 62, ty: 15, kind: 'boss_lava_lizard' },
  ];
  return lvl;
}

export function createEditorState(initial?: CustomLevelData | null): EditorState {
  return {
    data: initial ? cloneCustomLevel(initial) : createSamplePogoLevel(),
    brush: 'ground',
    scrollTileX: 0,
    pendingPipeStart: null,
    statusMessage: '左键绘制/放置 · 右键擦除 · AD/方向键卷动地图',
    statusTimer: 6,
    weaponCycleIndex: 0,
  };
}

export function cloneCustomLevel(data: CustomLevelData): CustomLevelData {
  return JSON.parse(JSON.stringify(data)) as CustomLevelData;
}

export function eraseAtTile(editor: EditorState, tx: number, ty: number): void {
  const d = editor.data;
  if (tx < 0 || tx >= d.widthTiles || ty < 0 || ty >= d.heightTiles) return;
  d.tiles[ty][tx] = TileType.Air;
  d.checkpoints = d.checkpoints.filter((c) => !(c.x === tx && c.y === ty));
  d.spikePipes = d.spikePipes.filter((s) => !(Math.abs(s.tx - tx) <= 1 && Math.abs(s.ty - ty) <= 1));
  d.pipes = d.pipes.filter(
    (p) =>
      !(Math.abs(p.tx1 - tx) <= 1 && Math.abs(p.ty1 - 1 - ty) <= 1) &&
      !(Math.abs(p.tx2 - tx) <= 1 && Math.abs(p.ty2 - 1 - ty) <= 1)
  );
  d.chests = d.chests.filter((c) => !(c.tx === tx && c.ty === ty));
  d.weaponPedestals = d.weaponPedestals.filter((w) => !(w.tx === tx && w.ty === ty));
  d.mushrooms = d.mushrooms.filter((m) => !(m.tx === tx && m.ty === ty));
  d.enemies = d.enemies.filter((e) => !(e.tx === tx && e.ty === ty));
}

export function paintAtTile(editor: EditorState, tx: number, ty: number): void {
  const d = editor.data;
  if (tx < 0 || tx >= d.widthTiles || ty < 0 || ty >= d.heightTiles) return;

  switch (editor.brush) {
    case 'erase':
      eraseAtTile(editor, tx, ty);
      return;
    case 'ground':
      d.tiles[ty][tx] = TileType.Ground;
      return;
    case 'brick':
      d.tiles[ty][tx] = TileType.Brick;
      return;
    case 'wood':
      d.tiles[ty][tx] = TileType.OneWayWood;
      return;
    case 'mushroom_plat':
      d.tiles[ty][tx] = TileType.OneWayMushroom;
      return;
    case 'water':
      d.tiles[ty][tx] = TileType.Water;
      return;
    case 'lava':
      d.tiles[ty][tx] = TileType.Lava;
      return;
    case 'spawn':
      d.spawnTile = { x: tx, y: Math.max(1, ty) };
      editor.statusMessage = `出生点已移至 (${tx}, ${ty})`;
      editor.statusTimer = 2.5;
      return;
    case 'goal':
      d.goalTile = { x: tx, y: ty };
      editor.statusMessage = `终点小井信物已移至 (${tx}, ${ty})`;
      editor.statusTimer = 2.5;
      return;
    case 'checkpoint':
      if (!d.checkpoints.some((c) => c.x === tx && c.y === ty)) {
        d.checkpoints.push({ x: tx, y: ty });
      }
      return;
    case 'pipe':
      if (!editor.pendingPipeStart) {
        editor.pendingPipeStart = { x: tx, y: ty + 1 };
        editor.statusMessage = '已放置管道入口！请再点击另一处放置出口管道';
        editor.statusTimer = 4;
      } else {
        d.pipes.push({
          tx1: editor.pendingPipeStart.x,
          ty1: editor.pendingPipeStart.y,
          tx2: tx,
          ty2: ty + 1,
        });
        editor.pendingPipeStart = null;
        editor.statusMessage = '✦ 双向马里奥管道配对完成！ ✦';
        editor.statusTimer = 3;
      }
      return;
    case 'spike_pipe':
      if (!d.spikePipes.some((s) => s.tx === tx && s.ty === ty)) {
        d.spikePipes.push({ tx, ty });
      }
      return;
    case 'chest':
      if (!d.chests.some((c) => c.tx === tx && c.ty === ty)) {
        d.chests.push({ tx, ty, reward: 'totem' });
      }
      return;
    case 'weapon_ped': {
      d.weaponPedestals = d.weaponPedestals.filter((w) => !(w.tx === tx && w.ty === ty));
      const wk = EDITOR_WEAPONS[editor.weaponCycleIndex % EDITOR_WEAPONS.length];
      editor.weaponCycleIndex += 1;
      d.weaponPedestals.push({ tx, ty, weapon: wk });
      editor.statusMessage = `放置武器台 (${wk})，再次点击可轮换其他武器`;
      editor.statusTimer = 2.5;
      return;
    }
    case 'mush_red':
    case 'mush_glow':
    case 'mush_golden': {
      const kind =
        editor.brush === 'mush_red'
          ? 'red'
          : editor.brush === 'mush_glow'
            ? 'glow'
            : 'golden';
      d.mushrooms = d.mushrooms.filter((m) => !(m.tx === tx && m.ty === ty));
      d.mushrooms.push({ tx, ty, kind });
      return;
    }
    default: {
      const kind = editor.brush as EnemyKind;
      d.enemies = d.enemies.filter((e) => !(e.tx === tx && e.ty === ty));
      d.enemies.push({ tx, ty, kind });
    }
  }
}

export function compileCustomLevel(data: CustomLevelData): LevelDefinition {
  const tiles: TileType[][] = data.tiles.map((row) =>
    row.map((v) => v as TileType)
  );
  const pipes: WarpPipe[] = [];
  data.pipes.forEach((p, idx) => {
    const pipeW = 24;
    const pipeH = 26;
    const x1 = p.tx1 * TILE_SIZE;
    const y1 = p.ty1 * TILE_SIZE - pipeH;
    const x2 = p.tx2 * TILE_SIZE;
    const y2 = p.ty2 * TILE_SIZE - pipeH;
    pipes.push(
      {
        id: `cp_${idx}_a`,
        x: x1,
        y: y1,
        w: pipeW,
        h: pipeH,
        destX: x2 + 26,
        destY: y2 - 4,
        style: 'green',
        label: `秘室 #${idx + 1}`,
      },
      {
        id: `cp_${idx}_b`,
        x: x2,
        y: y2,
        w: pipeW,
        h: pipeH,
        destX: x1 + 26,
        destY: y1 - 4,
        style: 'green',
        label: '返回入口',
      }
    );
  });

  const hasCustomBoss = data.enemies.some(
    (e) =>
      e.kind === 'boss_scarecrow' ||
      e.kind === 'boss_crab' ||
      e.kind === 'boss_mushroom' ||
      e.kind === 'boss_lava_lizard' ||
      e.kind === 'boss_slime'
  );

  return {
    index: 99,
    id: 'custom_level',
    name: `工坊关卡 · ${data.name}`,
    shortName: data.name.slice(0, 8),
    subtitle: '创意工坊自制关卡 · 找到终点信物通关！',
    biome: data.biome,
    widthTiles: data.widthTiles,
    heightTiles: data.heightTiles,
    tiles,
    spawnTile: { ...data.spawnTile },
    checkpoints: data.checkpoints.map((c) => ({ ...c })),
    goalTileX: data.goalTile.x,
    hasBoss: false,
    bossArenaStartTileX: hasCustomBoss ? 1 : undefined,
    enemies: data.enemies.map((e) => ({
      kind: e.kind,
      tileX: e.tx,
      tileY: e.ty,
      patrolRadius: 5,
    })),
    mushrooms: data.mushrooms.map((m) => ({
      kind: m.kind,
      tileX: m.tx,
      tileY: m.ty,
    })),
    chests: data.chests.map((c) => ({
      tileX: c.tx,
      tileY: c.ty,
      reward: c.reward,
    })),
    weaponPedestals: data.weaponPedestals.map((w) => ({
      weapon: w.weapon,
      tileX: w.tx,
      tileY: w.ty,
    })),
    clues: [
      {
        clueId: 'straw_hat',
        name: '工坊通关徽章',
        tileX: data.goalTile.x,
        tileY: data.goalTile.y,
      },
    ],
    pipes,
    spikePipes: data.spikePipes.map((s, idx) => ({
      tileX: s.tx,
      topTileY: s.ty,
      heightTiles: 2,
      cycleOffset: idx * 0.7,
    })),
    updrafts: [],
    movingPlatforms: [],
    switches: [],
    breakables: [],
    props: [
      { kind: 'signpost', x: (data.goalTile.x - 2) * TILE_SIZE, y: 16 * TILE_SIZE, layer: 'back' },
    ],
  };
}

export function encodeLevelShareCode(data: CustomLevelData): string {
  const json = JSON.stringify(data);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return `DDLV5:${globalThis.btoa(binary)}`;
}

export function decodeLevelShareCode(code: string): CustomLevelData | null {
  try {
    const trimmed = code.trim();
    const payload = trimmed.startsWith('DDLV5:') ? trimmed.slice(6) : trimmed;
    const binary = globalThis.atob(payload);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as Partial<CustomLevelData>;
    if (
      !parsed ||
      !Array.isArray(parsed.tiles) ||
      typeof parsed.widthTiles !== 'number' ||
      typeof parsed.heightTiles !== 'number'
    ) {
      return null;
    }
    return {
      ...createBlankCustomLevel(),
      ...parsed,
    } as CustomLevelData;
  } catch {
    return null;
  }
}
