import { isStageClueLocked } from '../game/mechanics';
import {
  TILE_SIZE, TileType, WORLD_VIEW_H, WORLD_VIEW_W,
  type BiomeId, type GameState, type LevelProp, type Projectile, type PropKind, type Rect,
} from '../game/types';
import type { BiomePalette } from './palette';

const BLOOM_DIVISOR = 3;
const BLOOM_W = Math.ceil(WORLD_VIEW_W / BLOOM_DIVISOR);
const BLOOM_H = Math.ceil(WORLD_VIEW_H / BLOOM_DIVISOR);
const AMBIENT_ALPHA = 0.66;
const BLOOM_ALPHA = 0.42;
const TOP_EDGE = 14;
const BOTTOM_EDGE = 12;
const FOREGROUND_SPEED = 1.22;

const AMBIENT: Record<BiomeId, string> = {
  farm: '#fff8ee',
  dock: '#f7faf2',
  ruins: '#dec1d9',
  forest: '#b0d0d4',
  mine: '#b6b4d8',
  volcano: '#e0b1ad',
};

interface PropLight {
  dx: number;
  dy: number;
  radius: number;
  color: string;
  reflectionWidth?: number;
}

const PROP_LIGHTS: Partial<Record<PropKind, PropLight>> = {
  lantern: { dx: 13, dy: -22, radius: 43, color: '#ffca73', reflectionWidth: 8 },
  firefly_lantern: { dx: 9, dy: -14, radius: 39, color: '#9cf8bd', reflectionWidth: 12 },
  campfire: { dx: 10, dy: -10, radius: 50, color: '#ffad61', reflectionWidth: 13 },
  vent_grate: { dx: 24, dy: -4, radius: 33, color: '#ff904f' },
  soup_pot: { dx: 12, dy: -13, radius: 27, color: '#ffd294' },
  anvil_station: { dx: 27, dy: -17, radius: 32, color: '#ffae62' },
  boss_rush_pillar: { dx: 15, dy: -24, radius: 39, color: '#e077fd' },
  departure_gate: { dx: 21, dy: -17, radius: 51, color: '#91eaff', reflectionWidth: 22 },
  giant_mushroom_bg: { dx: 17, dy: -37, radius: 41, color: '#a5bfff', reflectionWidth: 26 },
  crystal_cluster: { dx: 13, dy: -9, radius: 30, color: '#91defa' },
  crystal_seam: { dx: 10, dy: -8, radius: 25, color: '#b1a5f5' },
};

const GLOW_PROJECTILES = new Set<Projectile['kind']>([
  'magma_ball', 'star', 'boss_star', 'cat_meteor', 'spore_current', 'shockwave', 'flame_trail', 'slime_wave',
]);

interface FeatureTile {
  tx: number;
  ty: number;
  kind: TileType.Water | TileType.Lava | TileType.OneWayMushroom;
}

function* featureTiles(state: GameState, camX: number, camY: number, margin: number): Generator<FeatureTile> {
  const { widthTiles, heightTiles } = state.level;
  const left = Math.max(0, Math.floor((camX - margin) / TILE_SIZE));
  const right = Math.min(widthTiles, Math.ceil((camX + WORLD_VIEW_W + margin) / TILE_SIZE));
  const top = Math.max(0, Math.floor((camY - margin) / TILE_SIZE));
  const bottom = Math.min(heightTiles, Math.ceil((camY + WORLD_VIEW_H + margin) / TILE_SIZE));

  for (let ty = top; ty < bottom; ty++) {
    const row = state.tiles[ty];
    if (!row) continue;
    for (let tx = left; tx < right; tx++) {
      const kind = row[tx];
      if (kind === TileType.OneWayMushroom ||
          ((kind === TileType.Water || kind === TileType.Lava) && state.tiles[ty - 1]?.[tx] !== kind)) {
        yield { tx, ty, kind };
      }
    }
  }
}

function liquidLip(kind: TileType.Water | TileType.Lava, tx: number, t: number): number {
  return kind === TileType.Lava
    ? 2 + Math.round(Math.sin(t * 4.2 + tx * 1.3))
    : 1 + Math.round(Math.sin(t * 3.4 + tx * 0.71));
}

function propLightY(prop: LevelProp, light: PropLight, t: number): number {
  return prop.y + light.dy + (prop.kind === 'campfire' ? Math.round(Math.sin(t * 14) * 2) : 0);
}

interface Reflection extends Rect {
  color: string;
  alpha: number;
  profile: 'player' | 'cat' | 'projectile' | 'glow';
}

function reflectionSources(state: GameState, t: number, camX: number): Reflection[] {
  const { player, cat } = state;
  const sources: Reflection[] = [];
  // Edge tiles are still considered on a partially scrolled viewport, with up to 4px of ripple shift.
  const left = Math.floor(camX / TILE_SIZE) * TILE_SIZE - 4;
  const right = Math.ceil((camX + WORLD_VIEW_W) / TILE_SIZE) * TILE_SIZE + 4;
  const add = (x: number, y: number, w: number, h: number, color: string, alpha: number, profile: Reflection['profile']) => {
    if (x + w > left && x < right) sources.push({ x, y, w, h, color, alpha, profile });
  };
  add(player.x, player.y, player.w, player.h, '#263047', 0.3, 'player');
  add(cat.x, cat.y, cat.w, cat.h, '#222636', 0.29, 'cat');
  const glow = (x: number, y: number, width: number, height: number, color: string) => {
    add(x - width / 2, y - height / 2, width, height, color, 0.32, 'glow');
  };

  for (const prop of state.level.props) {
    const light = PROP_LIGHTS[prop.kind];
    if (!light?.reflectionWidth) continue;
    glow(prop.x + light.dx, propLightY(prop, light, t), light.reflectionWidth,
      prop.kind === 'departure_gate' ? 28 : 14, light.color);
  }
  for (const cp of state.checkpoints) {
    if (cp.lit) glow(cp.tileX * TILE_SIZE + 10, (cp.tileY + 1) * TILE_SIZE - 12, 12, 14, '#ffa956');
  }
  for (const mushroom of state.mushrooms) {
    if (mushroom.collected || mushroom.kind === 'red') continue;
    glow(mushroom.x + 7, mushroom.y + 7 + Math.sin(mushroom.bobPhase) * 1.5, 12, 9,
      mushroom.kind === 'golden' ? '#ffdc75' : '#86f3d8');
  }
  for (const shot of state.projectiles) {
    if (shot.life <= 0) continue;
    const r = Math.max(2, Math.min(12, shot.radius));
    add(shot.x - r, shot.y - r, r * 2, r * 2, shot.color, 0.32, 'projectile');
  }
  return sources;
}

function reflectionRow(ctx: CanvasRenderingContext2D, source: Reflection, sourceRow: number, x: number, y: number): void {
  const { w, profile } = source;
  if (profile === 'cat' && sourceRow < 0.24) {
    const ear = Math.max(1, Math.round(w * 0.2));
    ctx.fillRect(x, y, ear, 1);
    ctx.fillRect(x + Math.round(w) - ear, y, ear, 1);
    return;
  }
  const shape = profile === 'player' ? (sourceRow > 0.8 ? 0.62 : sourceRow < 0.22 ? 0.72 : 1)
    : profile === 'cat' ? (sourceRow > 0.79 ? 0.64 : 1)
      : Math.sqrt(Math.max(0, 1 - (sourceRow * 2 - 1) ** 2));
  const width = Math.max(1, Math.round(w * shape));
  ctx.fillRect(x + Math.round((w - width) / 2), y, width, 1);
}

export function drawWaterAndLavaReflections(
  ctx: CanvasRenderingContext2D, state: GameState, p: BiomePalette, camX: number, camY: number, t: number,
): void {
  let sources: Reflection[] | undefined;
  const opacity = ctx.globalAlpha;

  for (const { tx, ty, kind } of featureTiles(state, camX, camY, 0)) {
    if (kind === TileType.OneWayMushroom) continue;
    if (!sources) {
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      sources = reflectionSources(state, t, camX);
    }
    const lava = kind === TileType.Lava;
    const tileX = tx * TILE_SIZE;
    const tileY = ty * TILE_SIZE;
    const lip = liquidLip(kind, tx, t);
    const waterline = tileY + lip;
    const x = Math.round(tileX - camX);
    const y = Math.round(waterline - camY);
    const depth = TILE_SIZE - lip + (state.tiles[ty + 1]?.[tx] === kind ? 8 : 0);

    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y + 1, TILE_SIZE, depth - 1);
    ctx.clip();
    if (lava) {
      ctx.fillStyle = '#751a23';
      ctx.globalAlpha = opacity * 0.31;
      ctx.fillRect(x, y + 5, TILE_SIZE, depth - 5);
    }

    for (const source of sources) {
      if (source.y >= waterline || source.y + source.h < waterline - 55 ||
          source.x + source.w + 4 <= tileX || source.x - 4 >= tileX + TILE_SIZE) continue;

      // Fold the object about the lip and compress the vertical distance into shallow water.
      const mirrorScale = lava ? 0.34 : 0.45;
      const first = Math.max(2, Math.ceil((waterline - source.y - source.h) * mirrorScale));
      const last = Math.min(depth - 1, Math.floor((waterline - source.y) * mirrorScale));
      ctx.fillStyle = source.color;
      for (let row = first; row <= last; row++) {
        const sourceRow = (waterline - row / mirrorScale - source.y) / source.h;
        const wave = Math.sin(t * 4.6 + row * 0.84 + source.x * 0.029);
        const shift = Math.round(wave * Math.min(4, 1 + row * 0.18));
        ctx.globalAlpha = opacity * source.alpha * (1 - row / (depth + 3)) * (lava ? 0.57 : 1);
        reflectionRow(ctx, source, sourceRow, Math.round(source.x - camX) + shift, y + row);
      }
    }

    for (let i = 0; i < 3; i++) {
      const phase = t * (lava ? 5.3 : 3.6) + tx * 2.37 + ty * 0.83 + i * 2.61;
      const crest = Math.sin(phase);
      if (crest < 0.12) continue;
      const span = lava ? 3 : i === 0 ? 4 : 2;
      const rippleX = x + Math.round((TILE_SIZE - span) * (0.5 + Math.cos(phase * 0.7) * 0.46));
      const rippleY = y + 3 + i * 3 + Math.round(Math.sin(phase * 0.8));
      ctx.fillStyle = lava ? (i === 0 ? '#ffe478' : '#ff9b38') : (i === 0 ? p.waterTop : '#e2fcff');
      ctx.globalAlpha = opacity * crest * (lava ? 0.55 : 0.39);
      ctx.fillRect(rippleX, rippleY, span, 1);
      if (lava && crest > 0.8) ctx.fillRect(rippleX + 1, rippleY - 1, 1, 1);
    }
    ctx.restore();
  }
  if (sources) ctx.restore();
}

let buffers: { lightmap: CanvasRenderingContext2D; bloom: CanvasRenderingContext2D } | undefined;

function lightingBuffers(): typeof buffers {
  if (typeof document === 'undefined') return;
  if (buffers) return buffers;

  const lightCanvas = document.createElement('canvas');
  lightCanvas.width = WORLD_VIEW_W;
  lightCanvas.height = WORLD_VIEW_H;
  const bloomCanvas = document.createElement('canvas');
  bloomCanvas.width = BLOOM_W;
  bloomCanvas.height = BLOOM_H;
  const lightmap = lightCanvas.getContext('2d');
  const bloom = bloomCanvas.getContext('2d');
  if (lightmap && bloom) buffers = { lightmap, bloom };
  return buffers;
}

type AddLight = (x: number, y: number, radius: number, color: string, strength: number) => void;

function collectLights(state: GameState, p: BiomePalette, camX: number, camY: number, t: number, add: AddLight): void {
  const { player, cat } = state;
  const ultimate = player.ultimateActiveTimer > 0 || player.ultimateCutinTimer > 0;
  add(player.x + player.w / 2, player.y + player.h * 0.47, ultimate ? 64 + Math.sin(t * 10) * 4 : 39,
    ultimate ? '#ffdc89' : '#ffd492', ultimate ? 0.78 : 0.34);
  if (cat.pounceTimer > 0) add(cat.x + cat.w / 2, cat.y + cat.h / 2, 33, '#78f3ff', 0.68);

  for (const prop of state.level.props) {
    const light = PROP_LIGHTS[prop.kind];
    if (!light) continue;
    const pulse = 0.57 + 0.1 * Math.sin(t * 7 + prop.x * 0.048);
    add(prop.x + light.dx, propLightY(prop, light, t), light.radius, light.color, pulse);
  }
  for (const cp of state.checkpoints) {
    if (cp.lit) add(cp.tileX * TILE_SIZE + 10, (cp.tileY + 1) * TILE_SIZE - 12, 47, '#ffb65e',
      0.66 + Math.sin(t * 14) * 0.09);
  }
  for (const chest of state.chests) {
    if (!chest.opened) add(chest.x + 8, chest.y + 8, 22, '#ffce83', 0.33);
  }
  for (const totem of state.totems) {
    if (!totem.collected) add(totem.x + 8, totem.y + 8 + Math.sin(totem.bobPhase) * 2, 25, '#ffd281', 0.51);
  }
  for (const ped of state.weaponPedestals) {
    if (!ped.pickedUp) add(ped.x + 8, ped.y + 3 + Math.sin(ped.bobPhase) * 2, 26, '#ffd584', 0.45);
  }
  if (!isStageClueLocked(state)) {
    for (const clue of state.cluesOnMap) {
      if (!clue.collected) add(clue.x + 8, clue.y + 6 + Math.sin(clue.bobPhase) * 2.5, 37, '#ffed91', 0.58);
    }
  }
  for (const mushroom of state.mushrooms) {
    if (mushroom.collected || mushroom.kind === 'red') continue;
    add(mushroom.x + 7, mushroom.y + 7 + Math.sin(mushroom.bobPhase) * 1.5, 24,
      mushroom.kind === 'golden' ? '#ffdc75' : '#86f3d8', 0.53);
  }
  const sealTx = state.level.sealPedestalTileX;
  if (sealTx !== undefined) {
    const x = sealTx * TILE_SIZE;
    const y = 16 * TILE_SIZE;
    if (state.sealUnlocked || player.clues.length) add(x + 9, y - 29, 29, '#ffe46b', 0.52);
    if (!state.sealUnlocked) add(x + 25, y - 28, 45, '#cf9fff', 0.65 + Math.sin(t * 5) * 0.1);
  }

  for (const { tx, ty, kind } of featureTiles(state, camX, camY, 40)) {
    if (kind === TileType.Lava || kind === TileType.OneWayMushroom) {
      const lava = kind === TileType.Lava;
      const phase = Math.sin(t * 4.2 + tx * 1.3);
      add(tx * TILE_SIZE + TILE_SIZE / 2, ty * TILE_SIZE + (lava ? liquidLip(kind, tx, t) : 3),
        lava ? 21 : 16, lava ? '#ff982f' : (p.moteColors[0] ?? '#9bf7ff'),
        lava ? 0.37 + phase * 0.08 : 0.29 + phase * 0.07);
    }
  }
  for (const shot of state.projectiles) {
    if (shot.life > 0 && (shot.deflected || GLOW_PROJECTILES.has(shot.kind))) {
      add(shot.x, shot.y, Math.min(33, 11 + shot.radius * 1.25), shot.deflected ? '#ffe782' : shot.color,
        0.65 * Math.min(1, shot.life / 0.12));
    }
  }
  for (const slash of state.slashes) {
    if (slash.life <= 0) continue;
    const wide = slash.isFinisher || slash.isHammer;
    add(slash.x + (slash.isCatClaw || slash.isDownSlash ? 0 : slash.facing * (wide ? 11 : 6)),
      slash.y + (slash.isDownSlash ? 5 : 0), wide ? 27 : 20,
      slash.isCatClaw || slash.isDownSlash ? '#a5f7ff' : '#fff0bc',
      0.63 * Math.min(1, slash.life / slash.maxLife));
  }
}

export function applyDynamicLightingAndBloom(
  ctx: CanvasRenderingContext2D, state: GameState, p: BiomePalette, camX: number, camY: number, t: number,
): void {
  const surfaces = lightingBuffers();
  if (!surfaces) return;
  const { lightmap, bloom } = surfaces;

  lightmap.fillStyle = AMBIENT[state.level.biome];
  lightmap.fillRect(0, 0, WORLD_VIEW_W, WORLD_VIEW_H);
  bloom.globalCompositeOperation = 'source-over';
  bloom.clearRect(0, 0, BLOOM_W, BLOOM_H);
  bloom.globalCompositeOperation = 'lighter';

  collectLights(state, p, camX, camY, t, (worldX, worldY, radius, color, strength) => {
    const x = worldX - camX;
    const y = worldY - camY;
    if (x < -radius || y < -radius || x > WORLD_VIEW_W + radius || y > WORLD_VIEW_H + radius) return;

    // White restores the original scene color through multiply. Color is added separately in Bloom.
    const lift = lightmap.createRadialGradient(x, y, 0, x, y, radius);
    lift.addColorStop(0, `rgba(255,255,255,${Math.min(0.92, strength + 0.18)})`);
    lift.addColorStop(0.45, `rgba(255,255,255,${strength * 0.41})`);
    lift.addColorStop(1, 'rgba(255,255,255,0)');
    lightmap.fillStyle = lift;
    lightmap.fillRect(x - radius, y - radius, radius * 2, radius * 2);

    const bx = x * BLOOM_W / WORLD_VIEW_W;
    const by = y * BLOOM_H / WORLD_VIEW_H;
    const r = Math.max(2, radius * 0.64 / BLOOM_DIVISOR);
    const glow = bloom.createRadialGradient(bx, by, 0, bx, by, r);
    glow.addColorStop(0, color);
    glow.addColorStop(0.19, color);
    glow.addColorStop(1, 'transparent');
    bloom.globalAlpha = strength;
    bloom.fillStyle = glow;
    bloom.fillRect(bx - r, by - r, r * 2, r * 2);
  });
  bloom.globalAlpha = 1;

  ctx.save();
  const opacity = ctx.globalAlpha;
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = opacity * AMBIENT_ALPHA;
  ctx.drawImage(lightmap.canvas, 0, 0);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = opacity * BLOOM_ALPHA;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(bloom.canvas, 0, 0, WORLD_VIEW_W, WORLD_VIEW_H);
  ctx.restore();
}

const FOREGROUND: Record<BiomeId, { color: string; top: 'leaves' | 'vines' | 'stone'; bottom: 'grass' | 'stone' }> = {
  farm: { color: '#264636', top: 'leaves', bottom: 'grass' },
  dock: { color: '#203c4a', top: 'leaves', bottom: 'stone' },
  forest: { color: '#152c33', top: 'leaves', bottom: 'grass' },
  mine: { color: '#23203a', top: 'stone', bottom: 'stone' },
  volcano: { color: '#381e29', top: 'stone', bottom: 'stone' },
  ruins: { color: '#463044', top: 'vines', bottom: 'grass' },
};

function rockEdge(ctx: CanvasRenderingContext2D, x: number, edge: number, height: number, direction: 1 | -1): void {
  ctx.fillRect(x - 8, Math.min(edge, edge + direction * 3), 18, 3);
  ctx.fillRect(x - 5, Math.min(edge, edge + direction * (height - 2)), 12, height - 2);
  ctx.fillRect(x - 2, Math.min(edge, edge + direction * height), 5, height);
  ctx.fillRect(x + 9, Math.min(edge, edge + direction * 2), 4, 2);
}

export function drawForegroundParallaxSilhouettes(
  ctx: CanvasRenderingContext2D, biome: BiomeId, p: BiomePalette, camX: number, camY: number, t: number,
): void {
  const { color, top, bottom } = FOREGROUND[biome];
  const scroll = camX * FOREGROUND_SPEED;
  const spacing = 112;
  const first = Math.floor((scroll - 28) / spacing);
  const last = Math.ceil((scroll + WORLD_VIEW_W + 28) / spacing);

  ctx.save();
  const opacity = ctx.globalAlpha;
  ctx.globalCompositeOperation = 'source-over';
  for (let i = first; i <= last; i++) {
    const root = Math.round(i * spacing - scroll + Math.sin(i * 2.4) * 17);
    const sway = Math.round(Math.sin(t * 2.1 + i * 1.7 + camY * 0.018) * 2);
    const topHeight = TOP_EDGE - 2 - Math.round((1 + Math.cos(i * 2.8)) * 2);
    const bottomHeight = BOTTOM_EDGE - 2 - Math.round((1 + Math.sin(i * 2.1)) * 2);
    const foot = root + 54;
    ctx.fillStyle = color;
    ctx.globalAlpha = opacity * 0.34;
    if (top === 'stone') {
      rockEdge(ctx, root, 0, topHeight, 1);
    } else {
      ctx.fillRect(root - 11, 0, top === 'vines' ? 19 : 24, 2);
      for (let row = 2; row < topHeight; row++) {
        const x = root + Math.round(row * (sway + 3) / topHeight);
        ctx.fillRect(x, row, 2, 1);
        if (row % 3 === 0) ctx.fillRect(x - (row % 2 ? 3 : 0), row, top === 'vines' ? 5 : 8, 2);
      }
    }

    ctx.globalAlpha = opacity * 0.39;
    if (bottom === 'stone') {
      rockEdge(ctx, foot, WORLD_VIEW_H, bottomHeight, -1);
    } else {
      ctx.fillRect(foot - 11, WORLD_VIEW_H - 2, 24, 2);
      for (let blade = -2; blade <= 2; blade++) {
        const height = bottomHeight - Math.abs(blade) * 2;
        for (let row = 1; row <= height; row++) {
          const x = foot + blade * 3 + Math.round((blade + sway) * row / height);
          ctx.fillRect(x, WORLD_VIEW_H - row, row > height - 2 ? 1 : 2, 1);
        }
      }
    }
    ctx.fillStyle = p.dirtOutline;
    ctx.globalAlpha = opacity * 0.18;
    ctx.fillRect(foot - 6, WORLD_VIEW_H - 1, 14, 1);
  }
  ctx.restore();
}
