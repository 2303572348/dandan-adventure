import { BIOME_ATMOSPHERE, BIOME_PALETTES, BiomePalette } from './palette';
import { drawContactShadow, drawPixelGlow, drawPixelLine } from './pixelRenderer';
import { drawPanorama } from './panorama';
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

const BAYER_4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function pixelOval(
  ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string
): void {
  ctx.fillStyle = color;
  for (let row = -ry; row <= ry; row++) {
    const span = Math.floor(rx * Math.sqrt(1 - (row / ry) ** 2));
    ctx.fillRect(x - span, y + row, 2 * span + 1, 1);
  }
}

function crystalFacet(
  ctx: CanvasRenderingContext2D, x: number, base: number, width: number, height: number,
  dark: string, mid: string, light: string, direction = 1
): void {
  const shoulder = Math.max(2, Math.floor(height * 0.3));
  for (let row = 0; row < height; row++) {
    const taper = Math.floor(Math.min(1, row / shoulder) * (width - 1));
    const left = x - (taper >> 1);
    const y = base - (height - 1 - row) * direction;
    ctx.fillStyle = dark;
    ctx.fillRect(left, y, taper + 1, 1);
    if (taper < 2) continue;
    ctx.fillStyle = mid;
    ctx.fillRect(left + 1, y, taper - 1, 1);
    ctx.fillStyle = light;
    ctx.fillRect(left + 1, y, 1, 1);
  }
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

  // Warm haze breaks into a regular ordered pattern above the skyline.
  sky.fillStyle = p.skyBottom;
  sky.globalAlpha = 0.17;
  for (let y = 94; y < 160; y++) {
    const coverage = Math.round(12 * (1 - Math.abs(y - 137) / 44));
    for (let x = 0; x < VIEW_W; x++) {
      if (BAYER_4[(y & 3) * 4 + (x & 3)] < coverage) sky.fillRect(x, y, 1, 1);
    }
  }
  sky.globalAlpha = 1;

  const glow = sky.createRadialGradient(sunX, sunY, sunR * 0.6, sunX, sunY, sunR * 4.6);
  glow.addColorStop(0, p.sunHalo);
  glow.addColorStop(1, 'transparent');
  sky.fillStyle = glow;
  sky.fillRect(0, 0, VIEW_W, VIEW_H);

  if (biome !== 'mine') {
    const moon = biome === 'forest';
    const reach = sunR + 9;
    sky.fillStyle = p.sunHalo;
    for (let dy = -reach; dy <= reach; dy++) {
      for (let dx = -reach; dx <= reach; dx++) {
        const radius = Math.hypot(dx, dy);
        if (radius <= sunR || radius > reach) continue;
        const coverage = Math.floor((reach - radius) * 0.8);
        if (BAYER_4[(dy & 3) * 4 + (dx & 3)] < coverage) sky.fillRect(sunX + dx, sunY + dy, 1, 1);
      }
    }
    for (let dy = -sunR; dy <= sunR; dy++) {
      const span = Math.floor(Math.sqrt(sunR ** 2 - dy ** 2));
      const cutY = dy + 4;
      const cut = moon && Math.abs(cutY) < sunR - 2
        ? 6 - Math.floor(Math.sqrt((sunR - 2) ** 2 - cutY ** 2))
        : span + 1;
      const width = Math.min(2 * span + 1, span + cut);
      if (width <= 0) continue;
      sky.fillStyle = p.sunColor;
      sky.fillRect(sunX - span, sunY + dy, width, 1);
      if (dy > sunR / 2 && !moon) {
        sky.fillStyle = p.skyBottom;
        for (let dx = 0; dx < width; dx++) {
          if (BAYER_4[(dy & 3) * 4 + (dx & 3)] < 2 * (dy - sunR / 2)) {
            sky.fillRect(sunX - span + dx, sunY + dy, 1, 1);
          }
        }
      }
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
      if (island > 4) {
        far.fillStyle = p.farHillShade;
        far.fillRect(x + 1, horizonY - Math.round(island) + 3, 1, Math.round(island) - 3);
      }
      continue;
    }

    const y = Math.round(horizonY - ridge);
    far.fillStyle = p.farHill;
    far.fillRect(x, y, 2, VIEW_H - y);
    far.fillStyle = p.farHillShade;
    far.fillRect(x, y + 12 + Math.round(Math.sin(u * 9) * 4), 2, VIEW_H - y);
    if (biome === 'farm' || biome === 'ruins') {
      const cap = Math.max(0, Math.min(13, 120 - y + Math.round(Math.sin(u * 17) * 3)));
      if (cap > 0) {
        far.fillStyle = biome === 'farm' ? '#a7bdd8' : '#a77c8d';
        far.fillRect(x, y, 2, cap);
        far.fillStyle = biome === 'farm' ? '#e2e3e5' : '#dfa191';
        far.fillRect(x, y, 1, Math.max(1, cap - 3));
        if ((x & 6) === 2) far.fillRect(x + 1, y + cap, 1, 2);
      }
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
    for (const [x, y] of [[54, 121], [478, 127]]) {
      far.fillStyle = p.farHillShade;
      far.fillRect(x, y - 9, 5, 26);
      far.fillRect(x - 2, y - 13, 9, 5);
      far.fillRect(x, y - 16, 5, 3);
      far.fillStyle = p.cloudLight;
      far.fillRect(x + 1, y - 12, 3, 2);
      far.fillRect(x + 1, y - 5, 1, 16);
      far.fillStyle = p.farHill;
      far.fillRect(x - 8, y + 14, 22, 11);
    }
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
      const broken = x % 144 === 48;
      const top = broken ? 144 : 128 - (x % 96 ? 0 : 4);
      mid.fillStyle = p.midHillShade;
      mid.fillRect(x + 1, top + 8, 9, VIEW_H - top);
      mid.fillRect(x, top, broken ? 19 : 48, 8);
      mid.fillRect(x + 10, top + 8, 5, 9);
      if (!broken) mid.fillRect(x + 43, top + 8, 5, 9);
      mid.fillStyle = p.midHill;
      mid.fillRect(x, top, broken ? 17 : 48, 2);
      mid.fillRect(x + 2, top + 15, 2, VIEW_H - top - 15);
      for (let row = top + 12; row < VIEW_H; row += 11) mid.fillRect(x + 3, row, 6, 1);
      if (!broken) mid.fillRect(x + 14, top + 5, 24, 1);
    }
  }

  for (let i = 0; i < 24; i++) {
    const x = i * 32 + 16;
    const hash = (i * 71 + 23) % 97;
    const base = 204 + hash % 13;
    const h = 24 + hash % 36;
    if (biome === 'forest') {
      if (i % 3 === 1) {
        const cap = base - h + 7;
        mid.fillStyle = p.farHillShade;
        mid.fillRect(x + 8, cap, 6, h + 10);
        pixelOval(mid, x + 11, cap, 20, 7, p.farHillShade);
        pixelOval(mid, x + 10, cap - 2, 16, 5, p.farHill);
        mid.fillStyle = p.skyBottom;
        mid.fillRect(x + 1, cap - 4, 2, 1);
        mid.fillRect(x + 14, cap - 5, 3, 1);
        mid.fillRect(x + 21, cap, 2, 1);
      }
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
      near.fillRect(x + 1, y, w - 5, 7);
      near.fillRect(x - 1, y + 2, w - 1, 3);
      near.fillStyle = p.nearTreeHighlight;
      near.fillRect(x, y + 5, 2, h - 6);
      near.fillRect(x + 3, y + 2, w - 7, 2);
      for (let seam = 8; seam < h; seam += 12) {
        const dx = hash % 3 + 2;
        near.fillRect(x + dx, y + seam, 2 + seam % 3, 1);
        if (biome !== 'ruins') near.fillRect(x + dx + 2, y + seam + 1, 1, 3);
      }
      if (biome === 'mine' && i % 3 === 1) {
        crystalFacet(near, x + 6, base - 3, 6, 12, '#404968', '#587b99', '#89b9bc');
        crystalFacet(near, x + 10, base - 3, 4, 8, '#404968', '#746991', '#a48ba5');
        crystalFacet(far, x + 3, 19, 9, 20 + hash % 17, p.farHillShade, p.farHill, p.cloudLight, -1);
        crystalFacet(far, x + 12, 15, 6, 15 + hash % 9, p.farHillShade, p.farHill, p.cloudLight, -1);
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
  camY = 0,
  travel = 3250,
): void {
  if (drawPanorama(ctx, biome, camX, camY, t, travel)) return;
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
      ctx.fillRect(x + 2, y + 4, w - 4, 3);
      ctx.fillRect(x + 7, y + 7, w - 14, 2);
      ctx.fillRect(x + 14, y + 9, w - 32, 1);
      ctx.fillStyle = p.cloudLight;
      ctx.fillRect(x, y + 2, w, 2);
      ctx.fillRect(x + 3, y, w - 6, 3);
      ctx.fillRect(x + 9, y - 4, 14, 5);
      ctx.fillRect(x + 13, y - 6, 7, 2);
      ctx.fillRect(x + 24, y - 2, w - 37, 4);
      ctx.fillRect(x + 30, y - 5, w - 47, 4);
      ctx.fillRect(x + 34, y - 7, Math.max(2, w - 55), 2);
      ctx.fillRect(x + 6, y + 4, 10, 1);
      ctx.fillRect(x + 21, y + 4, 4, 2);
      ctx.fillRect(x + w - 15, y + 4, 8, 1);
      ctx.fillRect(x - 4, y + 4, 2, 1);
      ctx.fillRect(x + w + 2, y + 3, 2, 1);
      ctx.fillStyle = p.sunColor;
      ctx.fillRect(x + 14, y - 6, 5, 1);
      ctx.fillRect(x + 34, y - 7, Math.max(2, w - 57), 1);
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
      ctx.fillRect(x, y, 15, 1);
      ctx.fillRect(x + 2, y + 1, 11, 1);
      ctx.fillRect(x + 6, y - 10, 1, 10);
      ctx.fillStyle = '#fff5d8';
      for (let row = 0; row < 8; row++) ctx.fillRect(x + 5 - (row >> 1), y - 9 + row, 1 + (row >> 1), 1);
      ctx.fillStyle = '#b5d8d5';
      for (let row = 0; row < 6; row++) ctx.fillRect(x + 7, y - 7 + row, 1 + (row >> 1), 1);
      ctx.fillRect(x + 1, y + 3, 10, 1);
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
      const sourceY = 128 + i * 6;
      for (let row = sourceY; row < VIEW_H; row += 4) {
        const bend = Math.round(Math.sin((row - sourceY) * 0.08 + i) * 4);
        const width = 3 + Math.floor((row - sourceY) / 13);
        ctx.fillStyle = '#a84449';
        ctx.fillRect(x + bend, row, width + 4, 4);
        ctx.fillStyle = '#e57941';
        ctx.fillRect(x + bend + 2, row, width, 4);
        if (wrap(row - t * 43 - i * 7, 32) < 12) {
          ctx.fillStyle = '#ffbd62';
          ctx.fillRect(x + bend + 3, row, 2, 4);
        }
      }
      const alpha = ctx.globalAlpha;
      for (let puff = 0; puff < 4; puff++) {
        const age = wrap(t * 0.33 + puff / 4 + i * 0.2, 1);
        const px = x + 2 + Math.round(age * age * 28);
        const py = sourceY - 5 - Math.round(age * 55);
        const radius = 3 + Math.floor(age * 6);
        ctx.globalAlpha = alpha * (1 - age) * 0.52;
        pixelOval(ctx, px, py, radius, 2 + (radius >> 1), p.cloudShadow);
        pixelOval(ctx, px - 1, py - 1, radius - 1, 2 + (radius >> 2), p.cloudLight);
      }
      ctx.globalAlpha = alpha;
    }
  }

  drawSceneryStrip(ctx, mid, camX * 0.3, -Math.round(camY * 0.045));
  const rays = ctx.createLinearGradient(0, 0, 0, 200);
  rays.addColorStop(0, 'transparent');
  rays.addColorStop(0.25, p.godRayColor);
  rays.addColorStop(0.65, p.godRayColor);
  rays.addColorStop(1, 'transparent');
  ctx.fillStyle = rays;
  for (let i = 0; i < 4; i++) {
    const x = Math.round(wrap(75 + i * 141 + t * 2 - camX * 0.05, VIEW_W + 130)) - 25;
    const y = biome === 'mine' ? 15 : 0;
    ctx.save();
    ctx.globalAlpha *= 0.55;
    ctx.beginPath();
    ctx.moveTo(x - 3, y);
    ctx.lineTo(x + 12 + (i % 2) * 7, y);
    ctx.lineTo(x - 49, 200);
    ctx.lineTo(x - 93 - (i % 2) * 9, 200);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(x + 2, y);
    ctx.lineTo(x + 8 + (i % 2) * 7, y);
    ctx.lineTo(x - 57, 200);
    ctx.lineTo(x - 82 - (i % 2) * 9, 200);
    ctx.closePath();
    ctx.fill();
  }
  drawSceneryStrip(ctx, near, camX * 0.54, -Math.round(camY * 0.10));
}

const TERRAIN_VARIANTS = 12;
const terrainCache = new WeakMap<BiomePalette, HTMLCanvasElement>();
const waterCache = new WeakMap<BiomePalette, HTMLCanvasElement>();

const TOP_EDGE = 1;
const RIGHT_EDGE = 2;
const BOTTOM_EDGE = 4;
const LEFT_EDGE = 8;
const TERRAIN_CORNERS = [
  { diagonal: 'tl', edges: TOP_EDGE | LEFT_EDGE, x: 0, y: 0, dx: 1, dy: 1 },
  { diagonal: 'tr', edges: TOP_EDGE | RIGHT_EDGE, x: 15, y: 0, dx: -1, dy: 1 },
  { diagonal: 'bl', edges: BOTTOM_EDGE | LEFT_EDGE, x: 0, y: 15, dx: 1, dy: -1 },
  { diagonal: 'br', edges: BOTTOM_EDGE | RIGHT_EDGE, x: 15, y: 15, dx: -1, dy: -1 },
] as const;

function pixelNoise(x: number, y: number, seed: number): number {
  const mixed = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263) ^ Math.imul(seed + 1, 1274126177);
  return (Math.imul(mixed ^ (mixed >>> 13), 1274126177) >>> 0) / 0x100000000;
}

function bakeTerrain(p: BiomePalette): HTMLCanvasElement {
  const atlas = document.createElement('canvas');
  atlas.width = TERRAIN_VARIANTS * TILE_SIZE;
  atlas.height = 16 * 3 * TILE_SIZE;
  const ctx = atlas.getContext('2d')!;
  for (let i = 0; i < TERRAIN_VARIANTS; i++) {
    const x = i * TILE_SIZE;
    for (let depth = 0; depth < 2; depth++) {
      const y = depth * TILE_SIZE;
      ctx.fillStyle = depth ? p.dirtDark : p.dirtMid;
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      const light = depth ? p.dirtMid : p.dirtLight;
      const dark = depth ? p.dirtOutline : p.dirtDark;
      ctx.globalAlpha = 0.57;
      for (let py = 0; py < 16; py++) {
        for (let px = 0; px < 16; px++) {
          const grain = pixelNoise(px, py, i);
          const ridge = (px + py * 3 + i) % 8;
          if (grain < 0.09 || (ridge === 0 && grain < 0.63)) {
            ctx.fillStyle = light;
          } else if (grain > 0.94 || (ridge === 1 && grain > 0.58)) {
            ctx.fillStyle = dark;
          } else continue;
          ctx.fillRect(x + px, y + py, 1, 1);
        }
      }
      ctx.globalAlpha = 1;

      for (let j = 0; j < 3; j++) {
        const px = x + 2 + ((i * 5 + j * 7) % 11);
        const py = y + 3 + ((i * 3 + j * 5) % 10);
        ctx.fillStyle = dark;
        ctx.fillRect(px - 1, py, 4, 2);
        ctx.fillStyle = light;
        ctx.fillRect(px, py - 1, 2, 2);
        if (j === 0 && i % 3 !== 2) {
          ctx.fillStyle = p.pebble;
          ctx.fillRect(px, py - 1, 1, 1);
        }
      }

      if (i % 4 === 1) {
        drawPixelLine(ctx, x + 3, y + 12, x + 10, y + 6, dark);
        drawPixelLine(ctx, x + 6, y + 11, x + 13, y + 6, light);
        ctx.fillStyle = p.pebble;
        ctx.fillRect(x + 9, y + 9, 2, 1);
        ctx.fillRect(x + 12, y + 7, 1, 1);
      } else if (i % 6 === 2) {
        // Small ribbed shell impression.
        ctx.fillStyle = dark;
        ctx.fillRect(x + 5, y + 7, 6, 4);
        ctx.fillStyle = light;
        ctx.fillRect(x + 6, y + 6, 4, 1);
        ctx.fillRect(x + 5, y + 7, 1, 3);
        ctx.fillRect(x + 10, y + 7, 1, 3);
        ctx.fillRect(x + 7, y + 8, 2, 2);
      }
    }

    const y = 2 * TILE_SIZE;
    ctx.fillStyle = p.brickDark;
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
    for (let row = 0; row < 2; row++) {
      const by = y + 1 + row * 8;
      const seam = 5 + (i * 3 + row * 5) % 6;
      ctx.fillStyle = p.brickMid;
      ctx.fillRect(x, by, seam, 7);
      ctx.fillRect(x + seam + 1, by, 15 - seam, 7);
      ctx.fillStyle = p.brickLight;
      ctx.fillRect(x, by, seam, 1);
      ctx.fillRect(x + seam + 1, by, 15 - seam, 1);
      ctx.fillRect(x + seam + 1, by + 1, 1, 3);
      ctx.globalAlpha = 0.50;
      for (let py = 2; py <= 6; py++) {
        for (let px = 0; px < 16; px++) {
          if (px === seam) continue;
          const fleck = pixelNoise(px, py + row * 8, i);
          if (fleck > 0.12 && fleck < 0.87) continue;
          ctx.fillStyle = fleck < 0.12 ? p.brickLight : p.brickDark;
          ctx.fillRect(x + px, by + py, 1, 1);
        }
      }
      ctx.globalAlpha = 1;
    }
    if (i % 3 === 1) {
      ctx.fillStyle = p.brickDark;
      ctx.fillRect(x + 10, y + 10, 3, 1);
      ctx.fillRect(x + 12, y + 11, 1, 3);
    }
  }

  const rowHeight = TILE_SIZE * 3;
  for (let mask = 1; mask < 16; mask++) {
    ctx.drawImage(atlas, 0, 0, atlas.width, rowHeight, 0, mask * rowHeight, atlas.width, rowHeight);
    for (let row = 0; row < 3; row++) {
      const y = mask * rowHeight + row * TILE_SIZE;
      const outline = row === 2 ? p.brickDark : p.dirtOutline;
      const light = row === 2 ? p.brickLight : row === 1 ? p.dirtMid : p.dirtLight;
      for (let i = 0; i < TERRAIN_VARIANTS; i++) {
        const x = i * TILE_SIZE;
        ctx.fillStyle = light;
        if (mask & TOP_EDGE) ctx.fillRect(x + 1, y + 1, 14, 1);
        if (mask & LEFT_EDGE) ctx.fillRect(x + 1, y + 2, 1, 12);
        if (mask & RIGHT_EDGE) ctx.fillRect(x + 14, y + 2, 1, 12);
        if (mask & BOTTOM_EDGE) ctx.fillRect(x + 1, y + 14, 14, 1);
        ctx.fillStyle = outline;
        if (mask & TOP_EDGE) ctx.fillRect(x, y, 16, 1);
        if (mask & LEFT_EDGE) ctx.fillRect(x, y, 1, 16);
        if (mask & RIGHT_EDGE) ctx.fillRect(x + 15, y, 1, 16);
        if (mask & BOTTOM_EDGE) ctx.fillRect(x, y + 15, 16, 1);
        for (const corner of TERRAIN_CORNERS) {
          if ((mask & corner.edges) !== corner.edges) continue;
          ctx.clearRect(x + corner.x, y + corner.y, 1, 1);
          ctx.fillRect(x + corner.x + corner.dx, y + corner.y + corner.dy, 1, 1);
        }
      }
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
  underside: boolean,
  neighbors?: { tl?: boolean; tr?: boolean; bl?: boolean; br?: boolean; topIsBrick?: boolean }
): void {
  let atlas = terrainCache.get(p);
  if (!atlas) {
    atlas = bakeTerrain(p);
    terrainCache.set(p, atlas);
  }
  const brick = tile === TileType.Brick;
  const mask = (top ? TOP_EDGE : 0) | (right ? RIGHT_EDGE : 0)
    | (underside ? BOTTOM_EDGE : 0) | (left ? LEFT_EDGE : 0);
  const row = mask * 3 + (brick ? 2 : ty >= 18 ? 1 : 0);
  ctx.drawImage(atlas, wrap(hash, TERRAIN_VARIANTS) * TILE_SIZE, row * TILE_SIZE, TILE_SIZE, TILE_SIZE,
    x, y, TILE_SIZE, TILE_SIZE);

  if (neighbors) {
    ctx.fillStyle = brick ? p.brickDark : p.dirtOutline;
    for (const corner of TERRAIN_CORNERS) {
      if ((mask & corner.edges) !== 0 || neighbors[corner.diagonal] !== false) continue;
      const cx = x + corner.x;
      const cy = y + corner.y;
      ctx.fillRect(cx, cy, 1, 1);
      ctx.fillRect(cx + corner.dx, cy, 1, 1);
      ctx.fillRect(cx, cy + corner.dy, 1, 1);
    }
    if (!top && neighbors.topIsBrick !== undefined && brick !== neighbors.topIsBrick) {
      const inset = left ? 1 : 0;
      const width = 16 - inset - Number(right);
      ctx.fillStyle = neighbors.topIsBrick ? p.brickDark : p.dirtDark;
      ctx.fillRect(x + inset, y, width, 1);
      for (let i = inset + 1; i < inset + width - 1; i += 3) {
        const dy = 1 + ((i + hash) & 1);
        ctx.fillRect(x + i, y + 1, 2, dy);
        ctx.fillStyle = brick ? p.brickLight : p.dirtLight;
        ctx.fillRect(x + i, y + 1 + dy, 1, 1);
        ctx.fillStyle = neighbors.topIsBrick ? p.brickDark : p.dirtDark;
      }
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
  const ledge = brick;
  const leftLip = left ? 2 : 0;
  const rightLip = right ? 2 : 0;
  const capX = x + leftLip;
  const capW = TILE_SIZE - leftLip - rightLip;
  ctx.fillStyle = snow ? '#81acc0' : p.grassShade;
  ctx.fillRect(capX, y + 1, capW, ledge ? 3 : 5);
  ctx.fillStyle = snow ? '#c3dee6' : p.grassMid;
  ctx.fillRect(capX, y + 1, capW, ledge ? 2 : 4);
  ctx.fillStyle = snow ? '#f6fbf4' : p.grassTop;
  ctx.fillRect(capX, y + 1, capW, 1);
  ctx.fillRect(x + 2 + hash % 5, y + 2, 4, 1);

  const featureX = x + 3 + wrap(hash, 8);
  ctx.fillStyle = snow ? '#b7d6e3' : p.grassShade;
  ctx.fillRect(featureX, y + (ledge ? 3 : 5), 2 + hash % 3, ledge ? 2 : 2 + hash % 3);
  if (!ledge) {
    for (let i = leftLip + 1; i < 15 - rightLip; i += 4) {
      const drop = 1 + ((i + hash) & 3);
      ctx.fillStyle = snow ? '#a5c5d8' : p.grassShade;
      ctx.fillRect(x + i, y + 5, 2, drop);
      ctx.fillStyle = snow ? '#f6fbf4' : p.grassMid;
      ctx.fillRect(x + i, y + 4, 1, drop);
      if (sand || snow || biome === 'mine' || biome === 'volcano') {
        ctx.fillStyle = p.pebble;
        ctx.fillRect(x + i + 1, y + 6 + drop, 1, 1);
      } else {
        ctx.fillStyle = p.dirtDark;
        ctx.fillRect(x + i, y + 5 + drop, 1, 2);
        ctx.fillRect(x + i + 1, y + 7 + drop, 1, 1);
        ctx.fillStyle = p.dirtLight;
        ctx.fillRect(x + i + 1, y + 5 + drop, 1, 1);
      }
    }
  }

  if (snow || sand || biome === 'mine' || biome === 'volcano') {
    if (hash % 4 === 1) {
      ctx.fillStyle = snow ? '#ffffff' : p.pebble;
      ctx.fillRect(featureX - 1, y, 3, 1);
      ctx.fillRect(featureX, y - (biome === 'mine' ? 3 : 1), 1, biome === 'mine' ? 3 : 1);
      if (biome === 'mine') {
        ctx.fillStyle = p.grassTop;
        ctx.fillRect(featureX + 1, y - 2, 1, 2);
      }
    }
  } else if (hash % 4 === 0) {
    ctx.fillStyle = p.grassShade;
    const sway = Math.round(Math.sin(performance.now() * 0.003 + hash * 0.17));
    ctx.fillRect(featureX, y - 2, 1, 3);
    ctx.fillRect(featureX + sway, y - 3, 1, 2);
    ctx.fillStyle = p.grassMid;
    ctx.fillRect(featureX + 1, y - 1, 2, 1);
    if (hash % 12 === 0) {
      ctx.fillStyle = BIOME_ATMOSPHERE[biome].accent;
      ctx.fillRect(featureX + sway - 1, y - 4, 3, 2);
      ctx.fillStyle = '#fff2bb';
      ctx.fillRect(featureX + sway, y - 4, 1, 1);
    }
  }
}

function bakeWater(p: BiomePalette): HTMLCanvasElement {
  const ctx = sceneryLayer(TILE_SIZE);
  ctx.canvas.height = 2 * TILE_SIZE;
  const depth = ctx.createLinearGradient(0, 0, 0, TILE_SIZE);
  depth.addColorStop(0, p.waterTop);
  depth.addColorStop(0.28, p.waterMid);
  depth.addColorStop(1, p.waterDeep);
  ctx.fillStyle = depth;
  ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
  ctx.fillStyle = p.waterDeep;
  ctx.fillRect(0, TILE_SIZE, TILE_SIZE, TILE_SIZE);
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = p.waterMid;
  for (let y = 2; y < 2 * TILE_SIZE; y += 2) {
    for (let x = y % 3; x < TILE_SIZE; x += 3) ctx.fillRect(x, y, 1, 1);
  }
  return ctx.canvas;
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
  let atlas = waterCache.get(p);
  if (!atlas) {
    atlas = bakeWater(p);
    waterCache.set(p, atlas);
  }
  const phase = tx * 0.83;
  const lip = (column: number) => 1 + Math.round(Math.sin(t * 3.4 + phase + column / 19) * 0.9);
  if (surface) {
    for (let column = 0; column < TILE_SIZE; column += 2) {
      const offset = lip(column);
      const height = TILE_SIZE - offset;
      ctx.drawImage(atlas, column, 0, 2, height, x + column, y + offset, 2, height);
    }
    // Match the deep body color at the join with the tile below.
    ctx.fillStyle = p.waterDeep;
    ctx.fillRect(x, y + 15, TILE_SIZE, 1);
  } else {
    ctx.drawImage(atlas, 0, TILE_SIZE, TILE_SIZE, TILE_SIZE, x, y, TILE_SIZE, TILE_SIZE);
  }

  const alpha = ctx.globalAlpha;
  ctx.fillStyle = surface ? p.waterTop : p.waterMid;
  for (let band = 0; band < 3; band++) {
    const width = 2 + (hash + band) % 4;
    const speed = band % 2 ? -9 : 13;
    const ripple = Math.floor(wrap(t * speed + hash + band * 7, TILE_SIZE - width + 1));
    const rippleY = y + 4 + band * 4 + Math.round(Math.sin(t * 2 + phase + band));
    ctx.globalAlpha = alpha * (surface ? 0.55 : 0.27) * (1 - band * 0.23);
    ctx.fillRect(x + ripple, rippleY, width, 1);
    if (surface && band === 0 && Math.sin(t * 5 + hash) > 0.5) {
      ctx.globalAlpha = alpha * 0.85;
      ctx.fillRect(x + ripple + 1, rippleY - 1, 1, 1);
    }
  }
  if (surface && (leftBank || rightBank)) {
    const foam = 3 + Math.round((Math.sin(t * 4 + phase) + 1) * 1.5);
    ctx.fillStyle = p.waterTop;
    for (let i = 0; i < foam; i++) {
      const stagger = (i + Math.floor(t * 8)) % 3;
      ctx.globalAlpha = alpha * (1 - i / (foam + 1));
      if (leftBank) ctx.fillRect(x + i, y + lip(i) + stagger, 1, 1);
      if (rightBank) ctx.fillRect(x + 15 - i, y + lip(15 - i) + stagger, 1, 1);
    }
  }
  ctx.globalAlpha = alpha;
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

function woodGrain(
  ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number,
  light: string, dark: string
): void {
  for (let row = 2; row + 1 < height; row += 5) {
    const offset = 1 + (row * 7) % (width - 5);
    const span = Math.min(width - offset - 1, 4 + row % 7);
    ctx.fillStyle = dark;
    ctx.fillRect(x + offset, y + row + 1, span, 1);
    ctx.fillStyle = light;
    ctx.fillRect(x + offset + 1, y + row, span - 1, 1);
  }
}

function leafCluster(
  ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number,
  dark: string, mid: string, light: string
): void {
  ctx.fillStyle = dark;
  ctx.fillRect(x + 2, y, width - 5, height);
  ctx.fillRect(x, y + 3, width, height - 5);
  ctx.fillRect(x + width - 4, y + 1, 3, height - 4);
  ctx.fillStyle = mid;
  ctx.fillRect(x + 3, y + 1, width - 7, height - 3);
  ctx.fillRect(x + 1, y + 3, width - 3, height - 6);
  ctx.fillStyle = light;
  ctx.fillRect(x + 4, y + 1, (width - 5) >> 1, 1);
  ctx.fillRect(x + 2, y + 3, 2, 2);
  ctx.fillRect(x + width - 6, y + 3, 2, 1);
}

function carvedStone(
  ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, seed: number
): void {
  for (let row = 5; row < height - 1; row += 8) {
    const offset = 1 + ((row * 3 + seed) % (width - 3));
    ctx.fillStyle = '#675467';
    ctx.fillRect(x + 1, y + row, width - 2, 1);
    ctx.fillRect(x + offset, y + row - 2, 1, 2);
    ctx.fillStyle = '#c8ac9b';
    ctx.fillRect(x + 2, y + row + 1, Math.max(1, offset - 1), 1);
  }
}

export function drawBiomeProp(
  ctx: CanvasRenderingContext2D,
  prop: LevelProp | (Omit<LevelProp, 'kind'> & { kind: 'tree_apple' }),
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
      carvedStone(ctx, x + 62, y - 65, 10, 19, 3);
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
      woodGrain(ctx, x + 9, y - 37, 67, 30, '#df9d59', '#ac693c');
      ctx.fillStyle = '#75685f';
      ctx.fillRect(x + 7, y - 6, 72, 6);
      for (let stone = 0; stone < 10; stone++) {
        ctx.fillStyle = stone % 3 === 0 ? '#bd9f82' : '#9c8277';
        ctx.fillRect(x + 8 + stone * 7, y - 5 + stone % 2, 6, 2);
      }
      for (let r = 0; r < 24; r++) {
        const inset = Math.floor((23 - r) * 1.15);
        const roofY = y - 62 + r;
        ctx.fillStyle = '#4d201a';
        ctx.fillRect(x + inset - 2, roofY, 88 - inset * 2, 1);
        ctx.fillStyle = r === 0 ? '#e88355' : r % 4 === 0 ? '#90404c' : '#bf5545';
        ctx.fillRect(x + inset, roofY, 84 - inset * 2, 1);
        for (let tx = 5 + (Math.floor(r / 4) % 2) * 4; tx < 82; tx += 9) {
          if (tx <= inset + 1 || tx >= 82 - inset) continue;
          if (r % 4 === 0) {
            ctx.fillStyle = '#dc7650';
            ctx.fillRect(x + tx - 2, roofY, 3, 1);
          } else {
            ctx.fillStyle = r % 4 === 3 ? '#da6649' : '#7e3442';
            ctx.fillRect(x + tx, roofY, 1, 1);
          }
        }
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
      drawPixelGlow(ctx, x + 56, y - 18, 22, 'ember', 0.12 + 0.025 * Math.sin(t * 4));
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
      drawPixelGlow(ctx, x + 12, y - 8, 18, 'ember', 0.14);
      ctx.fillStyle = '#59393a';
      ctx.fillRect(x + 1, y - 3, 23, 3);
      ctx.fillStyle = '#552c38';
      ctx.fillRect(x, y - 13, 24, 4);
      ctx.fillRect(x + 3, y - 11, 18, 9);
      ctx.fillStyle = '#b06353';
      ctx.fillRect(x + 4, y - 11, 16, 7);
      ctx.fillStyle = '#713b4c';
      ctx.fillRect(x + 6, y - 5, 12, 2);
      ctx.fillRect(x + 18, y - 9, 2, 4);
      ctx.fillStyle = '#e39265';
      ctx.fillRect(x + 5, y - 9, 2, 4);
      ctx.fillRect(x + 8, y - 6, 4, 1);
      ctx.fillStyle = '#ffcc85';
      ctx.fillRect(x + 4, y - 14, 16, 3);
      ctx.fillStyle = '#ffe7ab';
      ctx.fillRect(x + 7, y - 13, 8, 1);
      ctx.fillStyle = '#d6754f';
      ctx.fillRect(x + 8 + Math.round(Math.sin(t * 3)) * 2, y - 13, 2, 1);
      ctx.fillRect(x + 15, y - 12, 2, 1);
      drawPixelLine(ctx, x + 14, y - 13, x + 20, y - 20, '#7d4a47', 2);
      for (let i = 0; i < 3; i++) {
        const life = (t * 0.8 + i / 3) % 1;
        const px = x + 7 + i * 4 + Math.round(Math.sin(life * 6 + i) * 2);
        ctx.fillStyle = `rgba(255, 242, 214, ${(1 - life) * 0.8})`;
        ctx.fillRect(px, y - 18 - Math.round(life * 16), 2 + i % 2, 3);
      }
      break;
    }

    case 'tree_apple':
    case 'tree_oak': {
      ctx.fillStyle = '#422214';
      ctx.fillRect(x + 11, y - 34, 12, 34);
      ctx.fillStyle = '#854f2b';
      ctx.fillRect(x + 13, y - 34, 8, 34);
      ctx.fillStyle = '#a6693c';
      ctx.fillRect(x + 14, y - 32, 3, 30);
      ctx.fillStyle = '#6c3e20';
      ctx.fillRect(x + 9, y - 4, 16, 4);
      drawPixelLine(ctx, x + 15, y - 8, x + 19, y - 30, '#643b35');
      drawPixelLine(ctx, x + 19, y - 6, x + 21, y - 26, '#a6693c');
      const sway = Math.round(Math.sin(t * 1.6 + prop.x * 0.05));
      const ox = x + sway;
      leafCluster(ctx, ox - 2, y - 55, 38, 20, '#28433e', '#3b6950', '#5d924d');
      leafCluster(ctx, ox + 8, y - 52, 22, 21, '#28433e', '#4d814d', '#77a951');
      leafCluster(ctx, ox + 1, y - 60, 17, 15, '#355944', '#619449', '#a7ce60');
      leafCluster(ctx, ox + 15, y - 61, 19, 15, '#416e44', '#639746', '#93be54');
      leafCluster(ctx, ox + 6, y - 68, 21, 13, '#4a7847', '#80aa4c', '#c2d770');
      for (const [ax, ay] of [[9, -43], [23, -47], [17, -53], [28, -55]]) {
        ctx.fillStyle = '#744047';
        ctx.fillRect(ox + ax, y + ay, 4, 3);
        ctx.fillStyle = '#ed6550';
        ctx.fillRect(ox + ax + 1, y + ay - 1, 2, 3);
        ctx.fillStyle = '#ffd18b';
        ctx.fillRect(ox + ax + 1, y + ay - 1, 1, 1);
      }
      break;
    }

    case 'tree_pine': {
      ctx.fillStyle = '#38221d';
      ctx.fillRect(x + 10, y - 22, 8, 22);
      ctx.fillStyle = '#5e3c31';
      ctx.fillRect(x + 12, y - 22, 4, 22);
      for (let tier = 0; tier < 4; tier++) {
        const peak = y - 43 - tier * 9;
        const center = x + 14 + Math.round(Math.sin(t * 1.3 + prop.x) * tier / 3);
        const width = 16 - tier * 3;
        for (let row = 0; row < 20 - tier; row++) {
          const span = Math.max(1, Math.floor(width * row / (17 - tier)));
          ctx.fillStyle = '#203b43';
          ctx.fillRect(center - span, peak + row, span * 2 + 1, 1);
          if (row > 1 && row < 18 - tier) {
            ctx.fillStyle = row % 5 < 2 ? '#4b8c72' : '#316654';
            ctx.fillRect(center - span + 1, peak + row, span + (span >> 1), 1);
            if (row % 4 === 1) {
              ctx.fillStyle = '#7bae82';
              ctx.fillRect(center - span + 2, peak + row, 2 + tier % 2, 1);
            }
          }
        }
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
      ctx.fillStyle = '#97603a';
      ctx.fillRect(x + 4 + sw, y - 21, 3, 3);
      ctx.fillRect(x + 7 + sw, y - 19, 1, 1);
      ctx.fillStyle = '#fff39a';
      ctx.fillRect(x + 3 + sw, y - 25, 3, 1);
      ctx.fillRect(x + 1 + sw, y - 22, 1, 2);
      ctx.fillRect(x + 9 + sw, y - 23, 2, 1);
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
      ctx.fillStyle = '#e2ad70';
      ctx.fillRect(x + 3, y - 14, 2, 1);
      ctx.fillRect(x + 19, y - 14, 2, 1);
      ctx.fillRect(x + 7, y - 10, 6, 1);
      ctx.fillRect(x + 11, y - 5, 5, 1);
      ctx.fillStyle = '#66505a';
      for (const dx of [4, 20]) {
        ctx.fillRect(x + dx, y - 10, 1, 1);
        ctx.fillRect(x + dx, y - 5, 1, 1);
      }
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
      drawPixelGlow(ctx, x + 13, y - 22, 15, 'ember', 0.27 + Math.sin(t * 9 + prop.x) * 0.05);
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
      ctx.fillStyle = '#936b62';
      ctx.fillRect(x + 11, y - 26, 4, 1);
      ctx.fillRect(x + 10, y - 19, 6, 1);
      ctx.fillStyle = '#6a4b54';
      ctx.fillRect(x + 14, y - 24, 1, 5);
      break;
    }

    case 'giant_mushroom_bg': {
      drawPixelGlow(ctx, x + 17, y - 34, 26, 'violet', 0.22);
      ctx.fillStyle = '#443553';
      ctx.fillRect(x + 12, y - 29, 9, 28);
      ctx.fillRect(x + 10, y - 4, 14, 4);
      ctx.fillStyle = '#947b9f';
      ctx.fillRect(x + 13, y - 26, 6, 24);
      ctx.fillStyle = '#cbb6bf';
      ctx.fillRect(x + 14, y - 24, 2, 18);
      ctx.fillRect(x + 12, y - 4, 3, 2);
      pixelOval(ctx, x + 17, y - 34, 17, 10, '#3b2b57');
      pixelOval(ctx, x + 17, y - 30, 14, 4, '#87689e');
      for (const offset of [-10, -6, 0, 6, 10]) {
        drawPixelLine(ctx, x + 17, y - 27, x + 17 + offset, y - 31, '#54416f');
      }
      pixelOval(ctx, x + 17, y - 36, 15, 7, '#8259a9');
      pixelOval(ctx, x + 15, y - 39, 10, 3, '#b581bc');
      for (const [dx, dy] of [[8, -37], [17, -41], [23, -35], [28, -33], [13, -33]]) {
        ctx.fillStyle = '#5daab5';
        ctx.fillRect(x + dx, y + dy, 3, 2);
        ctx.fillStyle = Math.sin(t * 2 + dx) > -0.3 ? '#b7ffe8' : '#8ed4d6';
        ctx.fillRect(x + dx + 1, y + dy - 1, 1, 2);
      }
      break;
    }

    case 'firefly_lantern': {
      drawPixelGlow(ctx, x + 9, y - 14, 17, 'mint', 0.24 + 0.05 * Math.sin(t * 4));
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
      ctx.fillStyle = '#456175';
      ctx.fillRect(x + 4, y - 15, 1, 3);
      ctx.fillRect(x + 13, y - 15, 1, 3);
      ctx.fillRect(x + 3, y - 12, 12, 1);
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
      carvedStone(ctx, x + 3, y - 42, 12, 42, 5);
      ctx.fillStyle = '#7d6b5d';
      ctx.fillRect(x, y - 46, 18, 5);
      ctx.fillRect(x + 1, y - 4, 16, 4);
      ctx.fillStyle = '#8aa844';
      ctx.fillRect(x + 2, y - 46, 8, 3);
      ctx.fillRect(x + 4, y - 43, 3, 6);
      break;
    }

    case 'ruin_arch': {
      ctx.fillStyle = '#524050';
      ctx.fillRect(x, y - 56, 10, 56);
      ctx.fillRect(x + 36, y - 56, 10, 56);
      ctx.fillStyle = '#a28b78';
      ctx.fillRect(x + 2, y - 54, 6, 54);
      ctx.fillRect(x + 38, y - 54, 6, 54);
      carvedStone(ctx, x + 1, y - 53, 8, 53, 1);
      carvedStone(ctx, x + 37, y - 53, 8, 53, 4);
      for (let dx = -2; dx < 48; dx++) {
        const shoulder = Math.floor(11 * ((dx - 23) / 24) ** 2);
        const top = y - 63 + shoulder;
        ctx.fillStyle = '#524050';
        ctx.fillRect(x + dx, top, 1, 10);
        if (dx % 7 === 0) continue;
        ctx.fillStyle = '#a28b78';
        ctx.fillRect(x + dx, top + 1, 1, 7);
        ctx.fillStyle = '#d5b697';
        ctx.fillRect(x + dx, top + 2, 1, 1);
      }
      ctx.fillStyle = '#8b7373';
      ctx.fillRect(x - 1, y - 4, 12, 4);
      ctx.fillRect(x + 35, y - 4, 12, 4);
      ctx.fillStyle = '#8aa844';
      ctx.fillRect(x + 13, y - 61, 9, 2);
      ctx.fillRect(x + 29, y - 62, 8, 2);
      ctx.fillRect(x + 34, y - 60, 2, 5);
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
      leafCluster(ctx, x, y - 10, 20, 10, '#294841', c1, c2);
      leafCluster(ctx, x + 3, y - 14, 12, 10, c1, c2, '#aac867');
      ctx.fillStyle = '#f25c5c';
      ctx.fillRect(x + 5, y - 7, 2, 2);
      ctx.fillRect(x + 13, y - 8, 2, 2);
      ctx.fillStyle = '#ffae8a';
      ctx.fillRect(x + 5, y - 7, 1, 1);
      ctx.fillRect(x + 13, y - 8, 1, 1);
      break;
    }

    case 'campfire': {
      const pulse = Math.sin(t * 11 + prop.x);
      drawPixelGlow(ctx, x + 10, y - 9, 26, 'ember', 0.33 + pulse * 0.045);
      ctx.fillStyle = '#472515';
      ctx.fillRect(x + 2, y - 5, 16, 5);
      ctx.fillStyle = '#8c512a';
      ctx.fillRect(x + 4, y - 4, 12, 3);
      ctx.fillStyle = '#d38a52';
      ctx.fillRect(x + 3, y - 3, 3, 2);
      ctx.fillRect(x + 14, y - 4, 3, 2);
      for (let row = 0; row < 11 + Math.round(pulse * 2); row++) {
        const width = Math.max(1, 5 - Math.floor(row * 0.45));
        const bend = Math.round(Math.sin(t * 9 + row * 0.25) * row * 0.18);
        ctx.fillStyle = '#e76541';
        ctx.fillRect(x + 10 + bend - width, y - 5 - row, width * 2 + 1, 1);
        if (width < 2) continue;
        ctx.fillStyle = '#ffb447';
        ctx.fillRect(x + 11 + bend - width, y - 5 - row, width * 2 - 2, 1);
      }
      ctx.fillStyle = '#fff5b8';
      ctx.fillRect(x + 9, y - 9, 3, 4);
      for (let i = 0; i < 3; i++) {
        const age = wrap(t * 1.3 + i / 3, 1);
        ctx.fillStyle = age < 0.5 ? '#ffe191' : '#da7859';
        ctx.fillRect(x + 7 + i * 3 + Math.round(age * 3), y - 15 - Math.round(age * 12), 1, 1);
      }
      break;
    }

    case 'anvil_station': {
      // Stardew Blacksmith Wooden Worktable + Glowing Iron Anvil + Sword Rack!
      ctx.fillStyle = '#3b1e0f';
      ctx.fillRect(x + 2, y - 16, 30, 16);
      ctx.fillStyle = '#a86432';
      ctx.fillRect(x + 4, y - 14, 26, 5);
      woodGrain(ctx, x + 4, y - 15, 26, 5, '#d69a5d', '#854829');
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
      ctx.fillRect(x + 7, y - 22, 3, 1);
      ctx.fillStyle = '#566382';
      ctx.fillRect(x + 13, y - 20, 7, 3);
      ctx.fillRect(x + 10, y - 17, 13, 1);
      ctx.fillStyle = '#343047';
      ctx.fillRect(x + 5, y - 23, 4, 2);
      ctx.fillRect(x + 23, y - 23, 7, 2);
      // Warm glowing ember forge beside anvil
      const flick = Math.sin(t * 11) > 0;
      drawPixelGlow(ctx, x + 28, y - 17, 12, 'ember', flick ? 0.24 : 0.16);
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
      ctx.fillStyle = '#a84769';
      ctx.fillRect(x + 5, y - 3, 20, 2);
      ctx.fillRect(x + 4, y - 7, 2, 4);
      ctx.fillStyle = '#ffe0d6';
      for (let stitch = 7; stitch < 25; stitch += 4) ctx.fillRect(x + stitch, y - 3, 1, 1);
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
      ctx.fillRect(x + 28, y - 23, 2, 1);
      ctx.fillStyle = '#bd7c66';
      ctx.fillRect(x + 23, y - 23, 2, 1);
      ctx.fillRect(x + 33, y - 23, 2, 1);
      // Fish bowl
      ctx.fillStyle = '#5ab4e6';
      ctx.fillRect(x + 10, y - 14, 8, 4);
      ctx.fillStyle = '#ffe56b';
      ctx.fillRect(x + 12, y - 15, 4, 2);
      ctx.fillStyle = '#daefe6';
      ctx.fillRect(x + 11, y - 13, 6, 1);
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
      woodGrain(ctx, x + 4, y - 13, 40, 13, '#cf9557', '#935b39');
      ctx.fillStyle = '#e8ba6d';
      ctx.fillRect(x + 4, y - 15, 40, 2);
      // Striped canopy awning
      for (let s = 0; s < 8; s++) {
        ctx.fillStyle = s % 2 === 0 ? '#3f84d6' : '#fff8e8';
        ctx.fillRect(x + s * 6, y - 42, 6, 9);
        ctx.fillStyle = s % 2 === 0 ? '#3265a7' : '#c0b6ca';
        ctx.fillRect(x + s * 6 + 1, y - 34, 4, 2);
        ctx.fillStyle = s % 2 === 0 ? '#7cb2de' : '#fffcf4';
        ctx.fillRect(x + s * 6 + 1, y - 41, 4, 1);
      }
      ctx.fillStyle = '#294d80';
      ctx.fillRect(x, y - 43, 48, 2);
      // Goods on counter (golden totem & red mushroom jar!)
      ctx.fillStyle = '#ffd94a';
      ctx.fillRect(x + 10, y - 20, 6, 5);
      ctx.fillStyle = '#e34848';
      ctx.fillRect(x + 30, y - 20, 6, 5);
      ctx.fillStyle = '#ffd29c';
      ctx.fillRect(x + 31, y - 21, 4, 1);
      ctx.fillRect(x + 31, y - 19, 1, 3);
      ctx.fillStyle = '#fff19d';
      ctx.fillRect(x + 11, y - 19, 2, 2);
      break;
    }

    case 'jukebox': {
      // Retro Stardew Wooden Musical Jukebox with glowing equalizer lights!
      ctx.fillStyle = '#3b1e10';
      ctx.fillRect(x + 4, y - 30, 20, 30);
      ctx.fillRect(x + 6, y - 34, 16, 5);
      ctx.fillStyle = '#9c4529';
      ctx.fillRect(x + 6, y - 28, 16, 26);
      woodGrain(ctx, x + 6, y - 27, 16, 25, '#ad5d3f', '#774050');
      ctx.fillStyle = '#ffd866';
      ctx.fillRect(x + 7, y - 32, 14, 4);
      ctx.fillStyle = '#d59362';
      ctx.fillRect(x + 6, y - 27, 16, 1);
      ctx.fillStyle = '#3c2c49';
      ctx.fillRect(x + 7, y - 26, 14, 13);
      drawPixelGlow(ctx, x + 14, y - 20, 13, 'aqua', 0.18 + 0.04 * Math.sin(t * 7));
      const bar1 = 3 + Math.round(Math.abs(Math.sin(t * 7)) * 6);
      const bar2 = 3 + Math.round(Math.abs(Math.cos(t * 9)) * 6);
      ctx.fillStyle = '#7ef2ff';
      ctx.fillRect(x + 8, y - 14 - bar1, 4, bar1);
      ctx.fillStyle = '#ff96c4';
      ctx.fillRect(x + 15, y - 14 - bar2, 4, bar2);
      ctx.fillStyle = '#5c3119';
      ctx.fillRect(x + 8, y - 11, 12, 8);
      ctx.fillStyle = '#bb875f';
      for (let row = 0; row < 4; row++) ctx.fillRect(x + 9, y - 11 + row * 2, 10, 1);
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
      woodGrain(ctx, x + 3, y - 32, 30, 18, '#e5bc7b', '#b58a5b');
      ctx.fillStyle = '#ffdf9b';
      ctx.fillRect(x + 3, y - 32, 30, 1);
      // Mini gold medals pinned on board
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#ffe052' : '#7ef2ff';
        ctx.fillRect(x + 6 + i * 6, y - 28, 4, 5);
        ctx.fillStyle = '#e84848';
        ctx.fillRect(x + 7 + i * 6, y - 23, 2, 3);
        ctx.fillStyle = '#fff1ba';
        ctx.fillRect(x + 7 + i * 6, y - 27, 1, 2);
        ctx.fillStyle = '#9b705e';
        ctx.fillRect(x + 6 + i * 6, y - 19, 4, 1);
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
      carvedStone(ctx, x + 5, y - 39, 20, 39, 1);
      ctx.fillStyle = '#4c354d';
      ctx.fillRect(x + 11, y - 32, 8, 17);
      const glow = Math.sin(t * 5);
      drawPixelGlow(ctx, x + 15, y - 24, 19, 'violet', 0.25 + glow * 0.08);
      crystalFacet(ctx, x + 15, y - 18, 7, 13, '#59355f', glow > -0.2 ? '#eb75b2' : '#9d70cc', '#ffe2ea');
      ctx.fillStyle = '#ffe566';
      ctx.fillRect(x + 8, y - 46, 14, 5);
      ctx.fillRect(x + 9, y - 49, 3, 3);
      ctx.fillRect(x + 14, y - 50, 3, 4);
      ctx.fillRect(x + 19, y - 49, 3, 3);
      ctx.fillStyle = '#be774f';
      ctx.fillRect(x + 8, y - 43, 14, 2);
      ctx.fillStyle = '#fff2b5';
      ctx.fillRect(x + 14, y - 49, 2, 3);
      ctx.fillRect(x + 10, y - 45, 10, 1);
      break;
    }

    case 'departure_gate': {
      drawPixelGlow(ctx, x + 21, y - 16, 26, 'aqua', 0.2 + Math.sin(t * 4) * 0.035);
      // Sunny Stardew Adventure Archway Signpost!
      ctx.fillStyle = '#3f2010';
      ctx.fillRect(x + 2, y - 40, 5, 40);
      ctx.fillRect(x + 35, y - 40, 5, 40);
      ctx.fillRect(x - 2, y - 46, 46, 12);
      ctx.fillStyle = '#c98642';
      ctx.fillRect(x + 3, y - 38, 3, 38);
      ctx.fillRect(x + 36, y - 38, 3, 38);
      ctx.fillRect(x, y - 44, 42, 8);
      woodGrain(ctx, x + 1, y - 44, 40, 8, '#e8af64', '#a76243');
      ctx.fillStyle = '#fff0b3';
      ctx.fillRect(x + 6, y - 42, 30, 4);
      ctx.fillStyle = '#925940';
      ctx.fillRect(x + 15, y - 41, 11, 1);
      ctx.fillRect(x + 25, y - 42, 2, 3);
      for (let knot = 0; knot < 4; knot++) {
        ctx.fillRect(x + 4, y - 8 - knot * 8, 1, 4);
        ctx.fillRect(x + 37, y - 11 - knot * 7, 1, 4);
      }
      pixelOval(ctx, x + 21, y - 17, 11, 16, 'rgba(121,203,236,0.19)');
      for (let i = 0; i < 12; i++) {
        const phase = t * 2.4 + i * Math.PI / 6;
        const px = x + 21 + Math.round(Math.cos(phase) * (7 + i % 4));
        const py = y - 17 + Math.round(Math.sin(phase) * (12 + i % 4));
        ctx.fillStyle = i % 4 === 0 ? '#ddfff2' : 'rgba(132,229,240,0.64)';
        ctx.fillRect(px, py, 1 + i % 3, 1);
      }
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
  const ctxAlpha = ctx.globalAlpha;
  ctx.save();
  for (let i = 0; i < count; i++) {
    const phase = t * (0.65 + i % 4 * 0.21) + i * 2.13;
    const near = i % 3 === 0;
    const depth = near ? 0.86 : 0.42;
    const speed = near ? 1 : 0.72;
    const life = wrap(t * (0.38 + (i % 4) * 0.06) + i * 0.31, 1);
    const x = Math.round(wrap(i * 83 + t * dx * speed + Math.sin(phase) * 9 - camX * depth, VIEW_W + 16)) - 8;
    const y = Math.round(wrap(i * 41 + t * dy * speed + Math.cos(phase) * 7 - camY * depth, VIEW_H + 16)) - 8;
    const pulse = 0.52 + 0.44 * Math.sin(2.3 * phase);
    const opacity = ctxAlpha * alpha * (near ? 1 : 0.68);
    ctx.globalAlpha = opacity * pulse;
    ctx.fillStyle = colors[i % colors.length];
    switch (biome) {
      case 'farm': {
        const turn = Math.sin(phase * 2.6);
        ctx.globalAlpha = opacity * (0.68 + pulse * 0.32);
        ctx.fillRect(x, y, i % 3 === 0 ? 1 : 2, 1);
        if (i % 3 === 0) {
          ctx.fillRect(x - 1, y - 1, 3, 1);
          ctx.fillRect(x + Math.round(turn), y + 1, 1, 2);
        } else {
          ctx.fillRect(x + Math.sign(turn), y + 1, 2, 1);
          ctx.fillStyle = '#fff4de';
          if (near) ctx.fillRect(x + 1, y, 1, 1);
        }
        break;
      }
      case 'dock':
        ctx.fillRect(x, y, near ? 3 : 1, 1);
        if (pulse > 0.72) {
          ctx.fillRect(x, y - 1, 1, 3);
          ctx.globalAlpha *= 0.5;
          ctx.fillRect(x + 3, y, 2 + i % 3, 1);
        }
        break;
      case 'forest': {
        const direction = Math.cos(phase) >= 0 ? 1 : -1;
        ctx.fillRect(x, y, near ? 2 : 1, 1);
        ctx.globalAlpha *= 0.43;
        ctx.fillRect(x - direction * 2, y + 1, 1, 1);
        if (near && pulse > 0.65) {
          drawPixelGlow(ctx, x, y, 5, 'mint', 0.52);
          ctx.globalAlpha *= 0.5;
          ctx.fillRect(x - direction * 4, y + 1, 1, 1);
        }
        break;
      }
      case 'mine': {
        const arm = near ? 2 : 1;
        const angle = phase * 1.4;
        ctx.fillRect(x, y, 1, 1);
        if (pulse > 0.5) {
          for (let cross = 0; cross < 4; cross++) {
            const theta = angle + cross * Math.PI / 2;
            ctx.fillRect(x + Math.round(Math.cos(theta) * arm), y + Math.round(Math.sin(theta) * arm), 1, 1);
          }
        }
        break;
      }
      case 'volcano': {
        const rise = y - Math.round(life * 12);
        ctx.globalAlpha = opacity * (1 - life) ** 1.5;
        ctx.fillStyle = colors[life < 0.3 ? 0 : life < 0.67 ? 1 : 2];
        ctx.fillRect(x, rise, 1, near && life < 0.72 ? 2 : 1);
        if (near && life < 0.45) {
          ctx.globalAlpha *= 0.4;
          ctx.fillRect(x - 1, rise + 3, 1, 2);
        }
        break;
      }
      case 'ruins': {
        const turn = Math.round(Math.sin(phase * 2.2));
        ctx.globalAlpha = opacity * (0.63 + pulse * 0.37);
        ctx.fillRect(x, y, 2, 1);
        ctx.fillRect(x + turn, y + 1, 2, 1);
        if (near && turn !== 0) {
          ctx.fillStyle = '#ffe2a0';
          ctx.fillRect(x + turn, y - 1, 1, 1);
          ctx.fillStyle = '#a75c62';
          ctx.fillRect(x - turn, y + 2, 1, 1);
        }
        break;
      }
    }
  }
  ctx.restore();
}
