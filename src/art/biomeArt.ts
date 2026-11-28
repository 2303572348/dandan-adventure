import { BIOME_ATMOSPHERE, BIOME_PALETTES, BiomePalette } from './palette';
import { drawContactShadow, drawPixelGlow, drawPixelLine } from './pixelRenderer';
import { BiomeId, LevelProp, TILE_SIZE, TileType, WORLD_VIEW_H, WORLD_VIEW_W } from '../game/types';

const VIEW_W = WORLD_VIEW_W;
const VIEW_H = WORLD_VIEW_H;
const SCENERY_WIDTH = 768;
const sceneryCache = new WeakMap<BiomePalette, Partial<Record<BiomeId, Scenery>>>();

interface Scenery {
  sky: HTMLCanvasElement;
  far: HTMLCanvasElement;
  mid: HTMLCanvasElement;
  near: HTMLCanvasElement;
}

function wrap(value: number, span: number): number {
  return ((value % span) + span) % span;
}

function sceneryLayer(width: number): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = VIEW_H;
  return canvas.getContext('2d')!;
}

function bakeScenery(biome: BiomeId, p: BiomePalette): Scenery {
  const sky = sceneryLayer(VIEW_W);
  const far = sceneryLayer(SCENERY_WIDTH);
  const mid = sceneryLayer(SCENERY_WIDTH);
  const near = sceneryLayer(SCENERY_WIDTH);
  const atmosphere = BIOME_ATMOSPHERE[biome];
  const sunX = biome === 'dock' ? 284 : biome === 'ruins' ? 244 : 270;
  const sunY = biome === 'ruins' ? 99 : 48;
  const sunR = biome === 'ruins' ? 28 : 15;

  const skyColor = sky.createLinearGradient(0, 0, 0, VIEW_H);
  skyColor.addColorStop(0, p.skyTop);
  skyColor.addColorStop(0.46, p.skyMid);
  skyColor.addColorStop(0.78, p.skyBottom);
  sky.fillStyle = skyColor;
  sky.fillRect(0, 0, VIEW_W, VIEW_H);

  const glow = sky.createRadialGradient(sunX, sunY, sunR * 0.6, sunX, sunY, sunR * 4.6);
  glow.addColorStop(0, p.sunHalo);
  glow.addColorStop(1, 'transparent');
  sky.fillStyle = glow;
  sky.fillRect(0, 0, VIEW_W, VIEW_H);

  if (biome !== 'mine') {
    const moon = biome === 'forest';
    for (let dy = -sunR; dy <= sunR; dy++) {
      const span = Math.floor(Math.sqrt(sunR ** 2 - dy ** 2));
      const cutY = dy + 4;
      const cut = moon && Math.abs(cutY) < sunR - 2
        ? 6 - Math.floor(Math.sqrt((sunR - 2) ** 2 - cutY ** 2))
        : span + 1;
      const width = Math.min(2 * span + 1, span + cut);
      if (width <= 0) continue;
      sky.fillStyle = dy > sunR / 2 && !moon ? p.skyBottom : p.sunColor;
      sky.fillRect(sunX - span, sunY + dy, width, 1);
    }
  }

  const horizonY = biome === 'dock' ? 146 : 142;
  for (let x = 0; x < SCENERY_WIDTH; x += 2) {
    const u = x / SCENERY_WIDTH * Math.PI * 2;
    const ridge = Math.sin(u * 2) * 22 + Math.sin(u * 3 + 1.4) * 13 + Math.cos(u * 7) * 5;
    if (biome === 'dock') {
      const island = Math.max(0, ridge - 10);
      far.fillStyle = p.farHill;
      far.fillRect(x, horizonY - Math.round(island), 2, Math.round(island));
      continue;
    }

    const y = Math.round(horizonY - ridge);
    far.fillStyle = p.farHill;
    far.fillRect(x, y, 2, VIEW_H - y);
    far.fillStyle = p.farHillShade;
    far.fillRect(x, y + 12 + Math.round(Math.sin(u * 9) * 4), 2, VIEW_H - y);
    if (biome === 'farm' || biome === 'ruins') {
      far.fillStyle = biome === 'farm' ? '#d5e5ec' : '#df9c82';
      far.fillRect(x, y, 2, Math.max(0, Math.min(5, 117 - y)));
    }

    if (biome === 'ruins') continue;
    const slope = Math.round(178 + Math.sin(u * 3) * 16 + Math.sin(u * 6 + 0.8) * 6);
    mid.fillStyle = p.midHillShade;
    mid.fillRect(x, slope, 2, VIEW_H - slope);
    mid.fillStyle = p.midHill;
    mid.fillRect(x, slope, 2, 5 + Math.floor(Math.sin(u * 10) * 2));

    if (biome === 'mine') {
      const tip = Math.round(17 + Math.sin(u * 9) * 9 + Math.sin(u * 23) * 5);
      far.fillStyle = '#14192d';
      far.fillRect(x, 0, 2, tip);
      far.fillStyle = p.farHill;
      far.fillRect(x, tip - 3, 2, 3);
    }
  }

  if (biome === 'dock') {
    const sea = far.createLinearGradient(0, horizonY, 0, VIEW_H);
    sea.addColorStop(0, '#61bfca');
    sea.addColorStop(0.28, '#368fb2');
    sea.addColorStop(1, '#245e92');
    far.fillStyle = sea;
    far.fillRect(0, horizonY, SCENERY_WIDTH, VIEW_H - horizonY);
  }

  // The mist passes in front of distant shapes and behind the nearer scenery.
  const mist = far.createLinearGradient(0, horizonY - 30, 0, horizonY + 42);
  mist.addColorStop(0, 'transparent');
  mist.addColorStop(0.46, atmosphere.mist);
  mist.addColorStop(1, 'transparent');
  far.fillStyle = mist;
  far.fillRect(0, horizonY - 30, SCENERY_WIDTH, 72);

  if (biome === 'ruins') {
    for (let x = 0; x < SCENERY_WIDTH; x += 48) {
      mid.fillStyle = p.midHillShade;
      mid.fillRect(x + 1, 136, 9, VIEW_H - 136);
      mid.fillRect(x, 128, 48, 8);
      mid.fillRect(x + 10, 136, 5, 9);
      mid.fillRect(x + 43, 136, 5, 9);
      mid.fillStyle = p.midHill;
      mid.fillRect(x, 128, 48, 2);
      mid.fillRect(x + 2, 143, 2, VIEW_H - 143);
      mid.fillRect(x + 14, 133, 24, 1);
    }
  }

  for (let i = 0; i < 24; i++) {
    const x = i * 32 + 16;
    const hash = (i * 71 + 23) % 97;
    const base = 204 + hash % 13;
    const h = 24 + hash % 36;
    if (biome === 'forest') {
      near.fillStyle = p.nearTree;
      near.fillRect(x - 2, base - h, 4, h + 14);
      for (let row = 0; row < h; row += 4) {
        const w = 2 + Math.floor(row * 11 / h);
        near.fillStyle = row % 12 === 0 ? p.nearTreeHighlight : p.nearTree;
        near.fillRect(x - w - 2, base - h + row, w * 2 + 3, 4);
        near.fillStyle = p.nearTree;
        near.fillRect(x - w, base - h + row + 1, w * 2 + 3, 4);
      }
    } else if (biome === 'mine' || biome === 'volcano' || biome === 'ruins') {
      const y = base - h - (biome === 'ruins' ? 0 : 8);
      const w = 8 + hash % 10;
      near.fillStyle = p.nearTree;
      near.fillRect(x - 3, y + 4, w + 3, VIEW_H - y);
      near.fillRect(x, y, w - 3, 7);
      near.fillStyle = p.nearTreeHighlight;
      near.fillRect(x, y + 5, 2, h - 6);
      near.fillRect(x + 3, y + 2, w - 7, 2);
      if (biome === 'mine' && i % 3 === 1) {
        near.fillStyle = '#5888a6';
        near.fillRect(x + 4, base - 13, 3, 8);
        near.fillRect(x + 7, base - 9, 2, 6);
      }
    } else if (biome === 'farm') {
      near.fillStyle = p.nearTree;
      near.fillRect(x - 2, base - h + 13, 4, h + 10);
      near.fillRect(x - 13, base - h + 7, 26, 12);
      near.fillRect(x - 9, base - h + 3, 20, 20);
      near.fillRect(x - 5, base - h, 12, 24);
      near.fillStyle = p.nearTreeHighlight;
      near.fillRect(x - 7, base - h + 4, 11, 3);
      near.fillRect(x - 11, base - h + 9, 7, 2);
    } else if (hash % 3 === 0) {
      near.fillStyle = '#78b6ae';
      near.fillRect(x - 8, base - 7, 18, 6);
      near.fillRect(x - 4, base - 10, 11, 4);
      near.fillStyle = '#b7d9bc';
      near.fillRect(x - 4, base - 10, 8, 1);
    }
  }

  return { sky: sky.canvas, far: far.canvas, mid: mid.canvas, near: near.canvas };
}

function drawSceneryStrip(
  ctx: CanvasRenderingContext2D,
  layer: HTMLCanvasElement,
  offset: number,
  y = 0
): void {
  const x = wrap(Math.round(offset), layer.width);
  const width = Math.min(VIEW_W, layer.width - x);
  ctx.drawImage(layer, x, 0, width, VIEW_H, 0, y, width, VIEW_H);
  if (width < VIEW_W) {
    const rest = VIEW_W - width;
    ctx.drawImage(layer, 0, 0, rest, VIEW_H, width, y, rest, VIEW_H);
  }
}

export function drawBiomeBackground(
  ctx: CanvasRenderingContext2D,
  biome: BiomeId,
  p: BiomePalette,
  camX: number,
  t: number,
  camY = 0
): void {
  let layers = sceneryCache.get(p);
  if (!layers) {
    layers = {};
    sceneryCache.set(p, layers);
  }
  const { sky, far, mid, near } = layers[biome] ??= bakeScenery(biome, p);
  ctx.drawImage(sky, 0, 0);

  if (biome === 'forest' || biome === 'mine') {
    ctx.fillStyle = p.sunColor;
    for (let i = 0; i < 24; i++) {
      const x = Math.round(wrap(i * 63 + 11 - camX * 0.045, VIEW_W));
      const y = 11 + (i * 29) % 99;
      const pulse = 0.56 + Math.sin(t * 2.6 + i * 1.8) * 0.28;
      ctx.globalAlpha = pulse;
      ctx.fillRect(x, y, 1, 1);
      if (pulse > 0.79) ctx.fillRect(x - 1, y, 3, 1);
    }
    ctx.globalAlpha = 1;
  } else {
    for (let i = 0; i < 6; i++) {
      const x = Math.round(wrap(i * 93 + t * (2.3 + i % 2) - camX * 0.07, VIEW_W + 100)) - 50;
      const y = 29 + i % 3 * 28;
      const w = 48 + i % 3 * 12;
      ctx.globalAlpha = biome === 'volcano' ? 0.48 : 0.71;
      ctx.fillStyle = p.cloudShadow;
      ctx.fillRect(x + 4, y + 4, w - 8, 5);
      ctx.fillStyle = p.cloudLight;
      ctx.fillRect(x, y + 2, w, 3);
      ctx.fillRect(x + 8, y - 1, w - 16, 4);
      ctx.fillRect(x + 15, y - 4, w - 34, 4);
    }
    ctx.globalAlpha = 1;
  }

  drawSceneryStrip(ctx, far, camX * 0.14);
  if (biome === 'dock') {
    for (let i = 0; i < 20; i++) {
      const x = Math.round(wrap(i * 89 + t * (5 + i % 4) - camX * 0.21, VIEW_W + 30)) - 15;
      const y = 149 + i * 4;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(235,255,244,0.41)' : 'rgba(190,250,249,0.21)';
      ctx.fillRect(x, y, 5 + i % 4 * 5, 1);
    }
    for (let i = 0; i < 3; i++) {
      const x = Math.round(wrap(i * 155 + t * 5 - camX * 0.18, VIEW_W + 40)) - 20;
      const y = 151 + Math.round(Math.sin(t * 2 + i) * 2);
      ctx.fillStyle = '#72574f';
      ctx.fillRect(x, y, 12, 2);
      ctx.fillStyle = '#fff5d8';
      ctx.fillRect(x + 5, y - 8, 2, 8);
      ctx.fillRect(x + 7, y - 6, 3, 5);
    }
    for (let i = 0; i < 4; i++) {
      const x = Math.round(wrap(i * 118 + t * 17 - camX * 0.22, VIEW_W + 30)) - 15;
      const y = 48 + i % 3 * 18 + Math.round(Math.sin(t * 3 + i) * 4);
      const wing = Math.sin(t * 7 + i) > 0 ? -1 : 1;
      ctx.fillStyle = '#fff9e9';
      ctx.fillRect(x, y, 2, 1);
      ctx.fillRect(x - 2, y + wing, 2, 1);
      ctx.fillRect(x + 2, y + wing, 2, 1);
    }
  } else if (biome === 'volcano') {
    for (let i = 0; i < 3; i++) {
      const x = Math.round(wrap(i * 167 + 50 - camX * 0.14, VIEW_W + 30)) - 15;
      ctx.fillStyle = '#a84430';
      ctx.fillRect(x, 129, 11, VIEW_H - 129);
      ctx.fillStyle = '#e57941';
      ctx.fillRect(x + 2, 130, 5, VIEW_H - 130);
      ctx.fillStyle = '#ffbd62';
      const streak = Math.floor((t * 43 + i * 37) % 88);
      ctx.fillRect(x + 4, 132 + streak, 2, 11);
    }
  }

  drawSceneryStrip(ctx, mid, camX * 0.3, -Math.round(camY * 0.045));
  ctx.fillStyle = p.godRayColor;
  for (let i = 0; i < 4; i++) {
    const x = Math.round(wrap(75 + i * 141 + t * 2 - camX * 0.05, VIEW_W + 130)) - 25;
    const y = biome === 'mine' ? 15 : 0;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 9 + (i % 2) * 7, y);
    ctx.lineTo(x - 55, 186);
    ctx.lineTo(x - 84 - (i % 2) * 9, 200);
    ctx.closePath();
    ctx.fill();
  }
  drawSceneryStrip(ctx, near, camX * 0.54, -Math.round(camY * 0.10));
}

const TERRAIN_VARIANTS = 12;
const terrainCache = new WeakMap<BiomePalette, HTMLCanvasElement>();

function bakeTerrain(p: BiomePalette): HTMLCanvasElement {
  const atlas = document.createElement('canvas');
  atlas.width = TERRAIN_VARIANTS * TILE_SIZE;
  atlas.height = 3 * TILE_SIZE;
  const ctx = atlas.getContext('2d')!;
  for (let i = 0; i < TERRAIN_VARIANTS; i++) {
    const x = i * TILE_SIZE;
    for (let depth = 0; depth < 2; depth++) {
      const y = depth * TILE_SIZE;
      ctx.fillStyle = depth ? p.dirtDark : p.dirtMid;
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = depth ? p.dirtMid : p.dirtLight;
      ctx.fillRect(x + (i * 3) % 8, y + 2 + i % 5, 5, 2);
      ctx.fillRect(x + 8 + i % 3, y + 10 + i % 4, 3, 1);
      ctx.fillStyle = depth ? p.dirtOutline : p.dirtDark;
      ctx.fillRect(x + 2 + i % 4, y + 11, 4 + i % 3, 2);
      ctx.fillRect(x + 11, y + i % 6 + 3, 2, 1);

      if (i % 3 === 0) {
        const px = x + 6 + i % 5;
        ctx.fillStyle = p.dirtOutline;
        ctx.fillRect(px - 1, y + 8, 5, 2);
        ctx.fillStyle = p.pebble;
        ctx.fillRect(px, y + 7, 3, 1);
      } else if (i % 3 === 1) {
        ctx.fillStyle = p.dirtOutline;
        ctx.fillRect(x + 7, y + 7, 3, 1);
        ctx.fillRect(x + 9, y + 8, 1, 2);
        ctx.fillRect(x + 10, y + 9, 3, 1);
      }
    }

    const y = 2 * TILE_SIZE;
    ctx.fillStyle = p.brickDark;
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
    for (let row = 0; row < 2; row++) {
      const by = y + 1 + row * 8;
      const seam = 5 + (i * 3 + row * 5) % 6;
      ctx.fillStyle = p.brickMid;
      ctx.fillRect(x + 1, by, seam - 1, 6);
      ctx.fillRect(x + seam + 1, by, 15 - seam, 6);
      ctx.fillStyle = p.brickLight;
      ctx.fillRect(x + 1, by, seam - 2, 1);
      ctx.fillRect(x + seam + 1, by, 14 - seam, 1);
      ctx.fillRect(x + 2 + i % 2, by + 3, 2, 1);
    }
    if (i % 3 === 1) {
      ctx.fillStyle = p.brickDark;
      ctx.fillRect(x + 10, y + 10, 3, 1);
      ctx.fillRect(x + 12, y + 11, 1, 3);
    }
  }
  return atlas;
}

export function drawTerrainTile(
  ctx: CanvasRenderingContext2D,
  biome: BiomeId,
  p: BiomePalette,
  tile: TileType.Ground | TileType.Brick,
  x: number,
  y: number,
  ty: number,
  hash: number,
  top: boolean,
  left: boolean,
  right: boolean,
  underside: boolean
): void {
  let atlas = terrainCache.get(p);
  if (!atlas) {
    atlas = bakeTerrain(p);
    terrainCache.set(p, atlas);
  }
  const row = tile === TileType.Brick ? 2 : ty >= 18 ? 1 : 0;
  ctx.drawImage(atlas, hash % TERRAIN_VARIANTS * TILE_SIZE, row * TILE_SIZE, TILE_SIZE, TILE_SIZE,
    x, y, TILE_SIZE, TILE_SIZE);

  if (left || right || underside) {
    ctx.fillStyle = tile === TileType.Brick ? p.brickDark : p.dirtOutline;
    if (left) ctx.fillRect(x, y, 1, TILE_SIZE);
    if (right) ctx.fillRect(x + 15, y, 1, TILE_SIZE);
    if (underside) ctx.fillRect(x, y + 15, TILE_SIZE, 1);
    if (left) {
      ctx.fillStyle = tile === TileType.Brick ? p.brickLight : p.dirtLight;
      ctx.fillRect(x + 1, y + 5, 1, 9 - hash % 4);
    }
  }
  if (underside && hash % 5 === 0 && (biome === 'farm' || biome === 'forest' || biome === 'ruins')) {
    const vx = x + 4 + hash % 7;
    ctx.fillStyle = p.grassShade;
    ctx.fillRect(vx, y + 15, 2, 6 + hash % 3);
    ctx.fillStyle = p.grassMid;
    ctx.fillRect(vx - 2, y + 17, 2, 2);
    ctx.fillRect(vx + 2, y + 19, 2, 2);
  }
  if (!top) return;

  const sand = biome === 'dock';
  const snow = biome === 'farm' && ty < 8;
  const ledge = tile === TileType.Brick;
  const leftLip = left ? 1 : 0;
  const rightLip = right ? 1 : 0;
  ctx.fillStyle = snow ? '#81acc0' : p.grassShade;
  ctx.fillRect(x - leftLip, y + 1, TILE_SIZE + leftLip + rightLip, ledge ? 3 : 5);
  ctx.fillStyle = snow ? '#c3dee6' : p.grassMid;
  ctx.fillRect(x - leftLip, y + 1, TILE_SIZE + leftLip + rightLip, ledge ? 2 : 4);
  ctx.fillStyle = snow ? '#f6fbf4' : p.grassTop;
  ctx.fillRect(x, y, TILE_SIZE, 2);
  ctx.fillRect(x + 2 + hash % 5, y + 2, 4, 1);

  const featureX = x + 3 + hash % 8;
  ctx.fillStyle = snow ? '#b7d6e3' : p.grassShade;
  ctx.fillRect(featureX, y + (ledge ? 3 : 5), 2 + hash % 3, ledge ? 2 : 2 + hash % 3);
  if (!ledge) ctx.fillRect(x + 12, y + 5, 2, 1 + (hash >> 2) % 3);

  if (snow || sand || biome === 'mine' || biome === 'volcano') {
    if (hash % 4 === 1) {
      ctx.fillStyle = snow ? '#ffffff' : p.pebble;
      ctx.fillRect(featureX - 1, y, 3, 1);
      ctx.fillRect(featureX, y - 1, 1, 1);
    }
  } else if (hash % 4 === 0) {
    ctx.fillStyle = p.grassShade;
    ctx.fillRect(featureX, y - 3, 1, 4);
    ctx.fillStyle = p.grassMid;
    ctx.fillRect(featureX + 1, y - 1, 2, 1);
    if (hash % 12 === 0) {
      ctx.fillStyle = BIOME_ATMOSPHERE[biome].accent;
      ctx.fillRect(featureX - 1, y - 4, 3, 2);
      ctx.fillStyle = '#fff2bb';
      ctx.fillRect(featureX, y - 4, 1, 1);
    }
  }
}

export function drawWaterTile(
  ctx: CanvasRenderingContext2D,
  p: BiomePalette,
  x: number,
  y: number,
  tx: number,
  hash: number,
  t: number,
  surface: boolean,
  leftBank: boolean,
  rightBank: boolean
): void {
  ctx.fillStyle = p.waterDeep;
  if (!surface) {
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
    const ripple = Math.floor(wrap(t * 7 + hash, 11));
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = p.waterMid;
    ctx.fillRect(x + ripple, y + 3 + hash % 8, 5, 1);
    ctx.globalAlpha = 1;
    return;
  }

  const wave = Math.round(Math.sin(t * 3.4 + tx * 0.71));
  const lip = y + 1 + wave;
  ctx.fillRect(x, lip, TILE_SIZE, y + TILE_SIZE - lip);
  ctx.fillStyle = p.waterMid;
  ctx.fillRect(x, lip + 1, TILE_SIZE, 6);
  ctx.fillStyle = p.waterTop;
  ctx.fillRect(x, lip, TILE_SIZE, 1);
  const glint = Math.floor(wrap(t * 15 + tx * 9, 12));
  ctx.globalAlpha = 0.46 + Math.sin(t * 4 + tx) * 0.18;
  ctx.fillRect(x + glint, lip + 3, 5, 1);
  ctx.fillRect(x + (glint + 6) % 13, lip + 8 + hash % 3, 3, 1);
  ctx.globalAlpha = 1;
  if (leftBank || rightBank) {
    const foam = 3 + Math.round((Math.sin(t * 4 + tx) + 1) * 1.5);
    ctx.fillStyle = '#e9fff7';
    if (leftBank) {
      ctx.fillRect(x, lip + 1, foam, 1);
      ctx.fillRect(x + 1, lip + 3, 2, 1);
    }
    if (rightBank) {
      ctx.fillRect(x + TILE_SIZE - foam, lip + 1, foam, 1);
      ctx.fillRect(x + TILE_SIZE - 3, lip + 3, 2, 1);
    }
  }
}

const PROP_FOOTPRINT: Partial<Record<LevelProp['kind'], number>> = {
  farmhouse: 86, mailbox: 14, signpost: 16, lantern: 16, campfire: 20,
  anvil_station: 34, jett_nest: 34, xiaojing_stall: 48, jukebox: 28,
  trophy_board: 36, boss_rush_pillar: 30, departure_gate: 42, soup_pot: 26,
};

export function drawBiomePropShadow(
  ctx: CanvasRenderingContext2D, prop: LevelProp, camX: number, camY: number
): void {
  const width = PROP_FOOTPRINT[prop.kind];
  if (width === undefined) return;
  const x = prop.x - camX;
  const y = prop.y - camY;
  if (x < -width - 4 || x > VIEW_W + 4 || y < -4 || y > VIEW_H + 4) return;
  drawContactShadow(ctx, x + width / 2, y + 1, width + 4);
}

const vignetteCache: Partial<Record<BiomeId, HTMLCanvasElement>> = {};

export function drawBiomeVignette(ctx: CanvasRenderingContext2D, biome: BiomeId): void {
  let vignette = vignetteCache[biome];
  if (!vignette) {
    const mask = sceneryLayer(VIEW_W);
    const falloff = mask.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 94, VIEW_W / 2, VIEW_H / 2, 247);
    falloff.addColorStop(0, 'transparent');
    falloff.addColorStop(0.43, 'transparent');
    falloff.addColorStop(1, BIOME_ATMOSPHERE[biome].edge);
    mask.fillStyle = falloff;
    mask.fillRect(0, 0, VIEW_W, VIEW_H);
    vignette = vignetteCache[biome] = mask.canvas;
  }
  ctx.drawImage(vignette, 0, 0);
}

export function drawBiomeProp(
  ctx: CanvasRenderingContext2D,
  prop: LevelProp,
  camX: number,
  camY: number,
  biome: BiomeId,
  t: number
): void {
  const x = Math.round(prop.x - camX);
  const y = Math.round(prop.y - camY);
  if (x < -120 || x > WORLD_VIEW_W + 120) return;

  switch (prop.kind) {
    case 'farmhouse': {
      ctx.fillStyle = '#5c3328';
      ctx.fillRect(x + 62, y - 66, 10, 22);
      ctx.fillStyle = '#8f4f3c';
      ctx.fillRect(x + 63, y - 65, 8, 20);
      for (let i = 0; i < 3; i++) {
        const phase = (t * 0.7 + i * 0.33) % 1;
        const px = Math.round(x + 66 + Math.sin(phase * 5) * 4);
        const py = Math.round(y - 68 - phase * 24);
        const sz = Math.round(3 + phase * 3);
        ctx.fillStyle = `rgba(255, 250, 238, ${(1 - phase) * 0.7})`;
        ctx.fillRect(px, py, sz, sz);
      }
      ctx.fillStyle = '#472515';
      ctx.fillRect(x + 6, y - 40, 74, 40);
      ctx.fillStyle = '#c48141';
      ctx.fillRect(x + 8, y - 38, 70, 38);
      ctx.fillStyle = '#9c5d2c';
      for (let wy = y - 33; wy < y; wy += 5) ctx.fillRect(x + 8, wy, 70, 1);
      ctx.fillStyle = '#75685f';
      ctx.fillRect(x + 7, y - 6, 72, 6);
      for (let r = 0; r < 24; r++) {
        const inset = Math.floor((23 - r) * 1.15);
        ctx.fillStyle = '#4d201a';
        ctx.fillRect(x + inset - 2, y - 62 + r, 88 - inset * 2, 1);
        ctx.fillStyle = r % 4 === 0 ? '#8c372b' : '#b84b39';
        ctx.fillRect(x + inset, y - 61 + r, Math.max(0, 84 - inset * 2), 1);
      }
      ctx.fillStyle = '#f0c778';
      ctx.fillRect(x + 2, y - 39, 82, 2);
      ctx.fillStyle = '#452212';
      ctx.fillRect(x + 20, y - 24, 15, 24);
      ctx.fillStyle = '#7d4421';
      ctx.fillRect(x + 22, y - 22, 11, 22);
      ctx.fillStyle = '#ffd966';
      ctx.fillRect(x + 30, y - 12, 2, 2);
      ctx.fillStyle = '#472515';
      ctx.fillRect(x + 46, y - 26, 20, 15);
      ctx.fillStyle = '#ffe58c';
      ctx.fillRect(x + 48, y - 24, 16, 11);
      ctx.fillStyle = '#fff9d6';
      ctx.fillRect(x + 49, y - 23, 6, 4);
      ctx.fillStyle = '#6c3b1c';
      ctx.fillRect(x + 55, y - 24, 2, 11);
      ctx.fillRect(x + 48, y - 19, 16, 2);
      ctx.fillStyle = '#693818';
      ctx.fillRect(x + 45, y - 11, 22, 4);
      ctx.fillStyle = '#5eb041';
      ctx.fillRect(x + 46, y - 13, 20, 3);
      ctx.fillStyle = '#eb5454';
      ctx.fillRect(x + 48, y - 14, 2, 2);
      ctx.fillRect(x + 56, y - 14, 2, 2);
      ctx.fillRect(x + 62, y - 14, 2, 2);
      break;
    }

    case 'windmill': {
      ctx.fillStyle = '#452314';
      ctx.fillRect(x + 6, y - 62, 26, 62);
      ctx.fillStyle = '#bd7b42';
      ctx.fillRect(x + 8, y - 60, 22, 60);
      ctx.fillStyle = '#965a2b';
      for (let wy = y - 54; wy < y; wy += 6) ctx.fillRect(x + 8, wy, 22, 1);
      ctx.fillStyle = '#a33c2e';
      ctx.fillRect(x + 5, y - 70, 28, 10);
      ctx.fillRect(x + 10, y - 76, 18, 6);
      ctx.fillRect(x + 15, y - 80, 8, 4);
      const hubX = x + 19;
      const hubY = y - 56;
      const baseAngle = t * 0.9;
      for (let i = 0; i < 4; i++) {
        const a = baseAngle + (i * Math.PI) / 2;
        const ex = hubX + Math.cos(a) * 28;
        const ey = hubY + Math.sin(a) * 28;
        drawPixelLine(ctx, hubX, hubY, ex, ey, '#4f2814', 2);
        const px = -Math.sin(a) * 5;
        const py = Math.cos(a) * 5;
        drawPixelLine(
          ctx,
          hubX + Math.cos(a) * 8 + px,
          hubY + Math.sin(a) * 8 + py,
          ex + px,
          ey + py,
          '#f5e5c0',
          2
        );
      }
      ctx.fillStyle = '#f2c977';
      ctx.fillRect(hubX - 2, hubY - 2, 5, 5);
      break;
    }

    case 'lighthouse': {
      // Red-and-white striped coastal Lighthouse with sweeping golden beam!
      ctx.fillStyle = '#382424';
      ctx.fillRect(x + 4, y - 74, 24, 74);
      for (let band = 0; band < 6; band++) {
        ctx.fillStyle = band % 2 === 0 ? '#fff6e8' : '#db4242';
        ctx.fillRect(x + 6, y - 12 - band * 12, 20, 12);
      }
      // Lantern gallery top
      ctx.fillStyle = '#2d3748';
      ctx.fillRect(x + 2, y - 78, 28, 5);
      ctx.fillRect(x + 6, y - 90, 20, 12);
      ctx.fillStyle = '#fff5a3';
      ctx.fillRect(x + 8, y - 88, 16, 9);
      ctx.fillStyle = '#c93838';
      ctx.fillRect(x + 4, y - 95, 24, 6);
      ctx.fillRect(x + 10, y - 100, 12, 5);
      // Rotating translucent beacon beam!
      const beamDir = Math.sin(t * 1.4);
      ctx.fillStyle = 'rgba(255, 246, 165, 0.22)';
      ctx.beginPath();
      ctx.moveTo(x + 16, y - 84);
      ctx.lineTo(x + 16 + beamDir * 90, y - 100);
      ctx.lineTo(x + 16 + beamDir * 90, y - 66);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'palm_tree': {
      // Swaying tropical beach palm tree with coconuts!
      const sway = Math.round(Math.sin(t * 2 + prop.x * 0.06) * 2);
      for (let i = 0; i < 8; i++) {
        const bend = Math.round(Math.sin(i * 0.35) * 4) + Math.round((i / 8) * sway);
        ctx.fillStyle = '#5c381f';
        ctx.fillRect(x + 12 + bend, y - 6 - i * 6, 7, 7);
        ctx.fillStyle = i % 2 === 0 ? '#a86b3a' : '#8a532a';
        ctx.fillRect(x + 13 + bend, y - 6 - i * 6, 5, 5);
      }
      const topX = x + 16 + sway;
      const topY = y - 54;
      // 4 arched pixel palm fronds
      const fronds = [
        [-18, 4],
        [-14, -10],
        [18, 4],
        [14, -10],
      ];
      for (const [fx, fy] of fronds) {
        drawPixelLine(ctx, topX, topY, topX + fx, topY + fy, '#2d7a36', 4);
        drawPixelLine(ctx, topX, topY - 1, topX + fx * 0.85, topY + fy - 1, '#66c74a', 2);
      }
      // Coconuts
      ctx.fillStyle = '#5c3118';
      ctx.fillRect(topX - 3, topY + 2, 4, 4);
      ctx.fillRect(topX + 1, topY + 3, 4, 4);
      break;
    }

    case 'seashell': {
      ctx.fillStyle = '#ffbfd4';
      ctx.fillRect(x + 2, y - 5, 7, 5);
      ctx.fillStyle = '#fff5f8';
      ctx.fillRect(x + 3, y - 4, 5, 2);
      ctx.fillStyle = '#ff8b66';
      ctx.fillRect(x + 14, y - 4, 4, 4);
      break;
    }

    case 'pier_railing': {
      ctx.fillStyle = '#493944';
      ctx.fillRect(x, y - 6, 64, 6);
      ctx.fillStyle = '#a76a47';
      ctx.fillRect(x, y - 6, 64, 2);
      for (let i = 0; i < 4; i++) {
        const postX = x + i * 20;
        ctx.fillStyle = '#503644';
        ctx.fillRect(postX, y - 22, 5, 22);
        ctx.fillStyle = '#b9875e';
        ctx.fillRect(postX + 1, y - 23, 3, 21);
        ctx.fillStyle = '#f0cf9c';
        ctx.fillRect(postX - 1, y - 17, 7, 2);
        if (i === 3) continue;
        drawPixelLine(ctx, postX + 3, y - 15, postX + 13, y - 12, '#aa7656', 2);
        drawPixelLine(ctx, postX + 13, y - 12, postX + 21, y - 15, '#aa7656', 2);
        const flutter = Math.sin(t * 6 - i) > 0 ? 1 : 0;
        ctx.fillStyle = i === 1 ? '#e0ad61' : '#3a9c98';
        ctx.fillRect(postX + 10, y - 12, 6, 4 + flutter);
        ctx.fillRect(postX + 12, y - 8, 3, 2 + flutter);
      }
      break;
    }

    case 'crystal_cluster': {
      // Glittering multi-colored mine crystal formation!
      const pulse = 0.2 + Math.sin(t * 4 + prop.x) * 0.1;
      ctx.fillStyle = `rgba(128, 244, 255, ${pulse})`;
      ctx.fillRect(x - 4, y - 26, 26, 26);
      ctx.fillStyle = '#25395e';
      ctx.fillRect(x + 4, y - 22, 8, 22);
      ctx.fillRect(x + 12, y - 16, 7, 16);
      ctx.fillRect(x - 1, y - 13, 6, 13);
      ctx.fillStyle = '#6ceeff';
      ctx.fillRect(x + 5, y - 21, 5, 20);
      ctx.fillStyle = '#d482ff';
      ctx.fillRect(x + 13, y - 15, 5, 14);
      ctx.fillStyle = '#ff72a8';
      ctx.fillRect(x, y - 12, 4, 11);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 6, y - 19, 2, 6);
      ctx.fillRect(x + 14, y - 13, 2, 4);
      break;
    }

    case 'crystal_seam': {
      const cx = x + 8;
      const pulse = 0.16 + 0.05 * Math.sin(t * 4 + prop.x);
      drawPixelGlow(ctx, cx, y - 3, 34, 'mint', pulse);

      ctx.fillStyle = '#232d42';
      ctx.fillRect(cx - 32, y - 2, 64, 2);
      ctx.fillRect(cx - 19, y - 5, 38, 4);
      ctx.fillRect(cx - 7, y - 8, 13, 4);
      drawPixelLine(ctx, cx - 31, y - 2, cx - 18, y - 2, '#54aeaa');
      drawPixelLine(ctx, cx - 18, y - 2, cx - 9, y - 6, '#88edd4');
      drawPixelLine(ctx, cx - 9, y - 6, cx + 3, y - 3, '#cbffe7', 2);
      drawPixelLine(ctx, cx + 3, y - 3, cx + 12, y - 7, '#79d5c7');
      drawPixelLine(ctx, cx + 12, y - 7, cx + 21, y - 2, '#88edd4');
      drawPixelLine(ctx, cx + 21, y - 2, cx + 30, y - 2, '#54aeaa');
      drawPixelLine(ctx, cx + 1, y - 4, cx + 5, y - 10, '#78bbae');
      drawPixelLine(ctx, cx - 12, y - 5, cx - 17, y - 9, '#70c5bc');
      break;
    }

    case 'mine_support': {
      ctx.fillStyle = '#381e12';
      ctx.fillRect(x, y - 62, 6, 62);
      ctx.fillRect(x + 44, y - 62, 6, 62);
      ctx.fillRect(x - 2, y - 64, 54, 7);
      ctx.fillStyle = '#874f29';
      ctx.fillRect(x + 1, y - 60, 4, 60);
      ctx.fillRect(x + 45, y - 60, 4, 60);
      ctx.fillRect(x, y - 63, 50, 5);
      // Hanging warm mine lantern!
      ctx.fillStyle = '#ffe578';
      ctx.fillRect(x + 23, y - 55, 5, 6);
      ctx.fillStyle = 'rgba(255,228,120,0.22)';
      ctx.fillRect(x + 15, y - 62, 20, 20);
      break;
    }

    case 'lava_pillar': {
      ctx.fillStyle = '#211319';
      ctx.fillRect(x + 2, y - 50, 16, 50);
      ctx.fillStyle = '#472c33';
      ctx.fillRect(x + 4, y - 48, 12, 48);
      // Glowing magma fissures running up the obsidian pillar!
      ctx.fillStyle = '#ff7324';
      ctx.fillRect(x + 8, y - 44, 2, 40);
      ctx.fillRect(x + 10, y - 28, 3, 2);
      ctx.fillStyle = '#ffe56b';
      ctx.fillRect(x + 8, y - 34 + Math.round(Math.sin(t * 5) * 2), 2, 8);
      break;
    }

    case 'vent_grate': {
      ctx.fillStyle = '#302035';
      ctx.fillRect(x, y - 5, 48, 5);
      ctx.fillStyle = '#a46268';
      ctx.fillRect(x + 1, y - 6, 46, 2);
      ctx.fillStyle = '#ffbc72';
      ctx.fillRect(x + 3, y - 4, 42, 2);
      ctx.fillStyle = '#493040';
      for (let dx = 5; dx < 45; dx += 7) ctx.fillRect(x + dx, y - 5, 3, 4);
      for (let i = 0; i < 6; i++) {
        const life = (t * 0.8 + i * 0.17) % 1;
        const px = x + 5 + i * 7 + Math.round(Math.sin(t * 3 + i) * 2);
        ctx.fillStyle = `rgba(255, 191, 127, ${(1 - life) * 0.72})`;
        ctx.fillRect(px, y - 8 - Math.round(life * 28), 2, i % 2 + 1);
      }
      break;
    }

    case 'soup_pot': {
      ctx.fillStyle = '#59393a';
      ctx.fillRect(x + 1, y - 3, 23, 3);
      ctx.fillStyle = '#552c38';
      ctx.fillRect(x, y - 13, 24, 4);
      ctx.fillRect(x + 3, y - 11, 18, 9);
      ctx.fillStyle = '#b06353';
      ctx.fillRect(x + 4, y - 11, 16, 7);
      ctx.fillStyle = '#ffcc85';
      ctx.fillRect(x + 4, y - 14, 16, 3);
      ctx.fillStyle = '#ffe7ab';
      ctx.fillRect(x + 7, y - 13, 8, 1);
      drawPixelLine(ctx, x + 14, y - 13, x + 20, y - 20, '#7d4a47', 2);
      for (let i = 0; i < 3; i++) {
        const life = (t * 0.8 + i / 3) % 1;
        const px = x + 7 + i * 4 + Math.round(Math.sin(life * 6 + i) * 2);
        ctx.fillStyle = `rgba(255, 242, 214, ${(1 - life) * 0.8})`;
        ctx.fillRect(px, y - 18 - Math.round(life * 16), 2 + i % 2, 3);
      }
      break;
    }

    case 'tree_oak': {
      ctx.fillStyle = '#422214';
      ctx.fillRect(x + 11, y - 34, 12, 34);
      ctx.fillStyle = '#854f2b';
      ctx.fillRect(x + 13, y - 34, 8, 34);
      ctx.fillStyle = '#a6693c';
      ctx.fillRect(x + 14, y - 32, 3, 30);
      ctx.fillStyle = '#6c3e20';
      ctx.fillRect(x + 9, y - 4, 16, 4);
      const sway = Math.round(Math.sin(t * 1.6 + prop.x * 0.05));
      const ox = x + sway;
      ctx.fillStyle = '#244c24';
      ctx.fillRect(ox - 2, y - 54, 38, 19);
      ctx.fillRect(ox + 1, y - 61, 32, 29);
      ctx.fillRect(ox + 6, y - 66, 22, 8);
      ctx.fillRect(ox + 10, y - 68, 14, 4);
      ctx.fillStyle = '#468a36';
      ctx.fillRect(ox, y - 53, 34, 15);
      ctx.fillRect(ox + 3, y - 60, 28, 24);
      ctx.fillRect(ox + 8, y - 65, 18, 9);
      ctx.fillStyle = '#75bf45';
      ctx.fillRect(ox + 8, y - 64, 15, 7);
      ctx.fillRect(ox + 2, y - 55, 13, 8);
      ctx.fillRect(ox + 17, y - 56, 13, 8);
      ctx.fillStyle = '#b4e86a';
      ctx.fillRect(ox + 9, y - 64, 8, 3);
      ctx.fillStyle = '#e84d45';
      ctx.fillRect(ox + 9, y - 43, 3, 3);
      ctx.fillRect(ox + 23, y - 47, 3, 3);
      ctx.fillRect(ox + 16, y - 54, 3, 3);
      break;
    }

    case 'tree_pine': {
      ctx.fillStyle = '#38221d';
      ctx.fillRect(x + 10, y - 22, 8, 22);
      ctx.fillStyle = '#5e3c31';
      ctx.fillRect(x + 12, y - 22, 4, 22);
      const tiers = [
        { w: 32, yOff: 22, h: 16 },
        { w: 26, yOff: 35, h: 15 },
        { w: 18, yOff: 47, h: 14 },
        { w: 10, yOff: 57, h: 10 },
      ];
      for (const tr of tiers) {
        ctx.fillStyle = '#1b473e';
        ctx.fillRect(x + 14 - tr.w / 2, y - tr.yOff - tr.h, tr.w, tr.h);
        ctx.fillStyle = '#2d6e5a';
        ctx.fillRect(x + 14 - tr.w / 2 + 2, y - tr.yOff - tr.h + 1, tr.w - 6, tr.h - 4);
        ctx.fillStyle = '#51a67e';
        ctx.fillRect(x + 14 - tr.w / 2 + 3, y - tr.yOff - tr.h + 1, Math.max(4, tr.w - 12), 3);
      }
      break;
    }

    case 'sunflower': {
      const sw = Math.round(Math.sin(t * 2.2 + prop.x * 0.1));
      ctx.fillStyle = '#3d782d';
      ctx.fillRect(x + 5, y - 16, 2, 16);
      ctx.fillStyle = '#5ea83c';
      ctx.fillRect(x + 2, y - 9, 4, 2);
      ctx.fillRect(x + 6, y - 6, 4, 2);
      ctx.fillStyle = '#e08b1b';
      ctx.fillRect(x + 1 + sw, y - 24, 10, 10);
      ctx.fillStyle = '#ffda47';
      ctx.fillRect(x + 2 + sw, y - 25, 8, 12);
      ctx.fillRect(x + sw, y - 23, 12, 8);
      ctx.fillStyle = '#5c311b';
      ctx.fillRect(x + 3 + sw, y - 22, 6, 6);
      break;
    }

    case 'flower_red':
    case 'flower_blue': {
      const sw = Math.round(Math.sin(t * 2.8 + prop.x * 0.2));
      ctx.fillStyle = '#479438';
      ctx.fillRect(x + 3, y - 6, 1, 6);
      ctx.fillRect(x + 9, y - 5, 1, 5);
      ctx.fillStyle = prop.kind === 'flower_red' ? '#f05a5a' : '#6ec6ff';
      ctx.fillRect(x + 2 + sw, y - 8, 3, 3);
      ctx.fillRect(x + 8 - sw, y - 7, 3, 3);
      ctx.fillStyle = '#fff59e';
      ctx.fillRect(x + 3 + sw, y - 7, 1, 1);
      ctx.fillRect(x + 9 - sw, y - 6, 1, 1);
      break;
    }

    case 'fence': {
      ctx.fillStyle = '#4a2614';
      ctx.fillRect(x + 2, y - 14, 4, 14);
      ctx.fillRect(x + 18, y - 14, 4, 14);
      ctx.fillRect(x, y - 11, 24, 3);
      ctx.fillRect(x, y - 6, 24, 3);
      ctx.fillStyle = '#c48342';
      ctx.fillRect(x + 3, y - 13, 2, 13);
      ctx.fillRect(x + 19, y - 13, 2, 13);
      ctx.fillRect(x + 1, y - 10, 22, 1);
      ctx.fillRect(x + 1, y - 5, 22, 1);
      break;
    }

    case 'mailbox': {
      ctx.fillStyle = '#4a2614';
      ctx.fillRect(x + 5, y - 16, 4, 16);
      ctx.fillStyle = '#a86734';
      ctx.fillRect(x + 6, y - 15, 2, 15);
      ctx.fillStyle = '#3c4a5c';
      ctx.fillRect(x + 2, y - 22, 11, 7);
      ctx.fillStyle = '#6c829e';
      ctx.fillRect(x + 3, y - 21, 9, 4);
      ctx.fillStyle = '#e84848';
      ctx.fillRect(x + 10, y - 25, 2, 5);
      ctx.fillRect(x + 12, y - 25, 3, 2);
      break;
    }

    case 'lantern': {
      ctx.fillStyle = '#3d2215';
      ctx.fillRect(x + 6, y - 28, 3, 28);
      ctx.fillRect(x + 6, y - 28, 8, 2);
      ctx.fillStyle = '#754629';
      ctx.fillRect(x + 7, y - 27, 1, 27);
      ctx.fillStyle = '#2d2326';
      ctx.fillRect(x + 10, y - 26, 6, 8);
      const flicker = Math.sin(t * 9 + prop.x) > -0.3;
      ctx.fillStyle = flicker ? '#ffe87c' : '#ffb84d';
      ctx.fillRect(x + 11, y - 24, 4, 5);
      ctx.fillStyle = '#fffce0';
      ctx.fillRect(x + 12, y - 23, 2, 2);
      break;
    }

    case 'giant_mushroom_bg': {
      ctx.fillStyle = '#3f2e47';
      ctx.fillRect(x + 12, y - 26, 10, 26);
      ctx.fillStyle = '#d6c3df';
      ctx.fillRect(x + 14, y - 26, 6, 26);
      ctx.fillStyle = '#361f52';
      ctx.fillRect(x + 2, y - 40, 30, 15);
      ctx.fillRect(x + 6, y - 44, 22, 5);
      ctx.fillStyle = '#7b55b8';
      ctx.fillRect(x + 4, y - 39, 26, 12);
      ctx.fillRect(x + 8, y - 43, 18, 5);
      ctx.fillStyle = '#8ef5ff';
      ctx.fillRect(x + 8, y - 38, 4, 3);
      ctx.fillRect(x + 18, y - 41, 4, 3);
      ctx.fillRect(x + 22, y - 34, 4, 3);
      break;
    }

    case 'firefly_lantern': {
      ctx.fillStyle = '#27283f';
      ctx.fillRect(x + 7, y - 13, 4, 13);
      ctx.fillRect(x + 2, y - 17, 14, 5);
      ctx.fillStyle = '#6b6689';
      ctx.fillRect(x + 8, y - 12, 2, 12);
      ctx.fillRect(x + 4, y - 18, 10, 2);
      ctx.fillStyle = '#6cddb3';
      ctx.fillRect(x + 4, y - 15, 10, 3);
      ctx.fillStyle = '#dafde0';
      ctx.fillRect(x + 6, y - 14, 6, 2);
      for (let i = 0; i < 4; i++) {
        const phase = t * (1.1 + i * 0.2) + i * 2 + prop.x * 0.04;
        const flyX = Math.round(x + 9 + Math.cos(phase) * (11 + i * 2));
        const flyY = Math.round(y - 18 + Math.sin(phase * 1.35) * (6 + i * 2));
        ctx.fillStyle = i % 2 === 0 ? '#c9faca' : '#f5de9e';
        ctx.fillRect(flyX, flyY, i % 2 + 1, 2);
      }
      break;
    }

    case 'ruin_pillar': {
      ctx.fillStyle = '#4a3d38';
      ctx.fillRect(x + 2, y - 44, 14, 44);
      ctx.fillStyle = '#9c8976';
      ctx.fillRect(x + 4, y - 42, 10, 42);
      ctx.fillStyle = '#c4b199';
      ctx.fillRect(x + 4, y - 42, 3, 40);
      ctx.fillStyle = '#7d6b5d';
      ctx.fillRect(x, y - 46, 18, 5);
      ctx.fillStyle = '#8aa844';
      ctx.fillRect(x + 2, y - 46, 8, 3);
      ctx.fillRect(x + 4, y - 43, 3, 6);
      break;
    }

    case 'ruin_arch': {
      ctx.fillStyle = '#4a3d38';
      ctx.fillRect(x, y - 56, 10, 56);
      ctx.fillRect(x + 36, y - 56, 10, 56);
      ctx.fillRect(x - 2, y - 62, 50, 12);
      ctx.fillStyle = '#9c8976';
      ctx.fillRect(x + 2, y - 54, 6, 54);
      ctx.fillRect(x + 38, y - 54, 6, 54);
      ctx.fillRect(x, y - 60, 46, 8);
      ctx.fillStyle = '#c4b199';
      ctx.fillRect(x + 2, y - 59, 42, 2);
      ctx.fillStyle = '#8aa844';
      ctx.fillRect(x + 6, y - 61, 14, 3);
      ctx.fillRect(x + 30, y - 61, 10, 4);
      break;
    }

    case 'signpost': {
      ctx.fillStyle = '#3f2010';
      ctx.fillRect(x + 6, y - 20, 4, 20);
      ctx.fillRect(x, y - 22, 18, 10);
      ctx.fillStyle = '#c98642';
      ctx.fillRect(x + 7, y - 19, 2, 19);
      ctx.fillRect(x + 1, y - 21, 15, 8);
      ctx.fillStyle = '#f2cc84';
      ctx.fillRect(x + 2, y - 20, 13, 2);
      ctx.fillStyle = '#5c2e14';
      ctx.fillRect(x + 4, y - 17, 8, 1);
      ctx.fillRect(x + 10, y - 18, 2, 3);
      break;
    }

    case 'bush': {
      const c1 = biome === 'ruins' ? '#6d8239' : '#3a7a34';
      const c2 = biome === 'ruins' ? '#95ab4a' : '#65b044';
      ctx.fillStyle = '#254a22';
      ctx.fillRect(x, y - 10, 20, 10);
      ctx.fillRect(x + 3, y - 13, 14, 4);
      ctx.fillStyle = c1;
      ctx.fillRect(x + 1, y - 9, 18, 8);
      ctx.fillStyle = c2;
      ctx.fillRect(x + 4, y - 12, 10, 5);
      ctx.fillStyle = '#f25c5c';
      ctx.fillRect(x + 5, y - 7, 2, 2);
      ctx.fillRect(x + 13, y - 8, 2, 2);
      break;
    }

    case 'campfire': {
      ctx.fillStyle = '#472515';
      ctx.fillRect(x + 2, y - 5, 16, 5);
      ctx.fillStyle = '#8c512a';
      ctx.fillRect(x + 4, y - 4, 12, 3);
      const f = Math.round(Math.sin(t * 14) * 2);
      ctx.fillStyle = '#eb5e28';
      ctx.fillRect(x + 5, y - 12 + f, 10, 8 - f);
      ctx.fillStyle = '#ffb703';
      ctx.fillRect(x + 7, y - 15 - f, 6, 10 + f);
      ctx.fillStyle = '#fff5b8';
      ctx.fillRect(x + 9, y - 9, 3, 4);
      break;
    }

    case 'anvil_station': {
      // Stardew Blacksmith Wooden Worktable + Glowing Iron Anvil + Sword Rack!
      ctx.fillStyle = '#3b1e0f';
      ctx.fillRect(x + 2, y - 16, 30, 16);
      ctx.fillStyle = '#a86432';
      ctx.fillRect(x + 4, y - 14, 26, 5);
      ctx.fillStyle = '#6e3d1c';
      ctx.fillRect(x + 5, y - 9, 4, 9);
      ctx.fillRect(x + 25, y - 9, 4, 9);
      // Heavy Iron Anvil on top
      ctx.fillStyle = '#2d3142';
      ctx.fillRect(x + 8, y - 24, 18, 8);
      ctx.fillStyle = '#6b7594';
      ctx.fillRect(x + 6, y - 24, 22, 4);
      ctx.fillStyle = '#c4cde0';
      ctx.fillRect(x + 8, y - 24, 14, 1);
      // Warm glowing ember forge beside anvil
      const flick = Math.sin(t * 11) > 0;
      ctx.fillStyle = flick ? '#ff912b' : '#eb5324';
      ctx.fillRect(x + 25, y - 19, 5, 5);
      ctx.fillStyle = '#fff3a3';
      ctx.fillRect(x + 26, y - 18, 2, 2);
      break;
    }

    case 'jett_nest': {
      // Cozy Plush Cat Cushion Bed + Fish-Treat Bowl + Hanging Ribbon Stand!
      ctx.fillStyle = '#472515';
      ctx.fillRect(x + 2, y - 10, 26, 10);
      ctx.fillStyle = '#e86882';
      ctx.fillRect(x + 3, y - 9, 24, 8);
      ctx.fillStyle = '#ffadc2';
      ctx.fillRect(x + 6, y - 8, 18, 5);
      // Little wooden sign with cat ears!
      ctx.fillStyle = '#5c3119';
      ctx.fillRect(x + 28, y - 22, 3, 22);
      ctx.fillStyle = '#f5d48a';
      ctx.fillRect(x + 22, y - 28, 14, 9);
      ctx.fillRect(x + 22, y - 31, 3, 3);
      ctx.fillRect(x + 33, y - 31, 3, 3);
      ctx.fillStyle = '#5c2e14';
      ctx.fillRect(x + 25, y - 25, 2, 2);
      ctx.fillRect(x + 31, y - 25, 2, 2);
      // Fish bowl
      ctx.fillStyle = '#5ab4e6';
      ctx.fillRect(x + 10, y - 14, 8, 4);
      ctx.fillStyle = '#ffe56b';
      ctx.fillRect(x + 12, y - 15, 4, 2);
      break;
    }

    case 'xiaojing_stall': {
      // Blue-and-white striped Stardew farmer's market stall!
      ctx.fillStyle = '#472515';
      ctx.fillRect(x + 2, y - 36, 4, 36);
      ctx.fillRect(x + 42, y - 36, 4, 36);
      ctx.fillRect(x + 2, y - 16, 44, 16);
      ctx.fillStyle = '#b87236';
      ctx.fillRect(x + 4, y - 14, 40, 14);
      ctx.fillStyle = '#e8ba6d';
      ctx.fillRect(x + 4, y - 15, 40, 2);
      // Striped canopy awning
      for (let s = 0; s < 8; s++) {
        ctx.fillStyle = s % 2 === 0 ? '#3f84d6' : '#fff8e8';
        ctx.fillRect(x + s * 6, y - 42, 6, 9);
      }
      ctx.fillStyle = '#294d80';
      ctx.fillRect(x, y - 43, 48, 2);
      // Goods on counter (golden totem & red mushroom jar!)
      ctx.fillStyle = '#ffd94a';
      ctx.fillRect(x + 10, y - 20, 6, 5);
      ctx.fillStyle = '#e34848';
      ctx.fillRect(x + 30, y - 20, 6, 5);
      break;
    }

    case 'jukebox': {
      // Retro Stardew Wooden Musical Jukebox with glowing equalizer lights!
      ctx.fillStyle = '#3b1e10';
      ctx.fillRect(x + 4, y - 30, 20, 30);
      ctx.fillRect(x + 6, y - 34, 16, 5);
      ctx.fillStyle = '#9c4529';
      ctx.fillRect(x + 6, y - 28, 16, 26);
      ctx.fillStyle = '#ffd866';
      ctx.fillRect(x + 7, y - 32, 14, 4);
      const bar1 = 3 + Math.round(Math.abs(Math.sin(t * 7)) * 6);
      const bar2 = 3 + Math.round(Math.abs(Math.cos(t * 9)) * 6);
      ctx.fillStyle = '#7ef2ff';
      ctx.fillRect(x + 8, y - 14 - bar1, 4, bar1);
      ctx.fillStyle = '#ff96c4';
      ctx.fillRect(x + 15, y - 14 - bar2, 4, bar2);
      ctx.fillStyle = '#5c3119';
      ctx.fillRect(x + 8, y - 11, 12, 8);
      break;
    }

    case 'trophy_board': {
      // Wooden Achievement & Medal Display Board!
      ctx.fillStyle = '#3d1f0e';
      ctx.fillRect(x + 4, y - 30, 3, 30);
      ctx.fillRect(x + 29, y - 30, 3, 30);
      ctx.fillRect(x + 1, y - 34, 34, 22);
      ctx.fillStyle = '#d9b06e';
      ctx.fillRect(x + 3, y - 32, 30, 18);
      // Mini gold medals pinned on board
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#ffe052' : '#7ef2ff';
        ctx.fillRect(x + 6 + i * 6, y - 28, 4, 5);
        ctx.fillStyle = '#e84848';
        ctx.fillRect(x + 7 + i * 6, y - 23, 2, 3);
      }
      break;
    }

    case 'boss_rush_pillar': {
      // Grand Crowned Boss Rush Colosseum Stone Monolith!
      ctx.fillStyle = '#382a38';
      ctx.fillRect(x + 4, y - 42, 22, 42);
      ctx.fillStyle = '#7c6a7d';
      ctx.fillRect(x + 6, y - 40, 18, 40);
      ctx.fillStyle = '#b59eb8';
      ctx.fillRect(x + 7, y - 38, 4, 36);
      const glow = Math.sin(t * 5) > -0.2;
      ctx.fillStyle = glow ? '#ff668a' : '#c77dff';
      ctx.fillRect(x + 12, y - 30, 6, 12);
      ctx.fillStyle = '#ffe566';
      ctx.fillRect(x + 8, y - 46, 14, 5);
      ctx.fillRect(x + 9, y - 49, 3, 3);
      ctx.fillRect(x + 14, y - 50, 3, 4);
      ctx.fillRect(x + 19, y - 49, 3, 3);
      break;
    }

    case 'departure_gate': {
      // Sunny Stardew Adventure Archway Signpost!
      ctx.fillStyle = '#3f2010';
      ctx.fillRect(x + 2, y - 40, 5, 40);
      ctx.fillRect(x + 35, y - 40, 5, 40);
      ctx.fillRect(x - 2, y - 46, 46, 12);
      ctx.fillStyle = '#c98642';
      ctx.fillRect(x + 3, y - 38, 3, 38);
      ctx.fillRect(x + 36, y - 38, 3, 38);
      ctx.fillRect(x, y - 44, 42, 8);
      ctx.fillStyle = '#fff0b3';
      ctx.fillRect(x + 6, y - 42, 30, 4);
      // Swirling portal sparkle beneath arch
      const p = 0.22 + Math.sin(t * 4) * 0.1;
      ctx.fillStyle = `rgba(126, 242, 255, ${p})`;
      ctx.fillRect(x + 8, y - 34, 26, 34);
      break;
    }
  }
}

const MOTE_MOTION = {
  farm: { count: 16, dx: 12, dy: 9, alpha: 0.58 },
  dock: { count: 16, dx: -29, dy: -5, alpha: 0.52 },
  forest: { count: 24, dx: 6, dy: -3, alpha: 0.76 },
  mine: { count: 16, dx: 5, dy: 3, alpha: 0.64 },
  volcano: { count: 24, dx: 13, dy: -27, alpha: 0.74 },
  ruins: { count: 18, dx: -16, dy: 11, alpha: 0.58 },
} satisfies Record<BiomeId, { count: number; dx: number; dy: number; alpha: number }>;

export function drawBiomeWeather(
  ctx: CanvasRenderingContext2D,
  biome: BiomeId,
  camX: number,
  t: number,
  camY = 0
): void {
  const { count, dx, dy, alpha } = MOTE_MOTION[biome];
  const colors = BIOME_PALETTES[biome].moteColors;
  ctx.save();
  for (let i = 0; i < count; i++) {
    const phase = t * (0.65 + i % 4 * 0.21) + i * 2.13;
    const depth = i % 3 === 0 ? 0.82 : 0.46;
    const x = Math.round(wrap(i * 83 + t * dx + Math.sin(phase) * 9 - camX * depth, VIEW_W + 12)) - 6;
    const y = Math.round(wrap(i * 41 + t * dy + Math.cos(phase) * 7 - camY * depth, VIEW_H + 12)) - 6;
    const pulse = 0.53 + 0.42 * Math.sin(2.3 * phase);
    ctx.globalAlpha = alpha * pulse;
    ctx.fillStyle = colors[i % colors.length];
    if (biome === 'forest' || biome === 'mine' || biome === 'volcano') {
      ctx.fillRect(x, y, 2, biome === 'volcano' ? 2 + i % 2 : 1);
      if (pulse > 0.7 && i % 2 === 0) {
        ctx.globalAlpha *= 0.35;
        ctx.fillRect(x - 1, y - 1, 4, 3);
        if (biome === 'mine') ctx.fillRect(x, y - 2, 1, 5);
      }
    } else if (biome === 'dock') {
      ctx.fillRect(x, y, 2 + i % 4, 1);
      if (pulse > 0.7) ctx.fillRect(x + 2, y - 1, 1, 1);
    } else {
      ctx.fillRect(x, y, 2, 1);
      ctx.fillRect(x + (Math.sin(phase * 3) > 0 ? 1 : -1), y + 1, 2, 1);
    }
  }
  ctx.restore();
}
