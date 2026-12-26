import type { BiomeId, PropKind } from '../game/types';
import { drawPixelGlow, drawPixelLine } from './pixelRenderer';

type Sheet = 'hearth' | 'wilds' | 'relics';
type Asset = PropKind | 'chest' | 'open';
type Context = CanvasRenderingContext2D;
// Source rectangle on the original 1536×1024 sheet, width in world units,
// and offset from the world anchor to the centre of the sprite.
type Crop = [Sheet, number, number, number, number, number, number];
const props: Partial<Record<Asset, Crop>> = {
  farmhouse: ['hearth', 20, 74, 482, 421, 109, 43],
  tree_oak: ['hearth', 520, 21, 504, 474, 91, 16],
  windmill: ['hearth', 1100, 11, 365, 484, 72, 19],
  sunflower: ['hearth', 70, 554, 367, 415, 27, 6],
  fence: ['hearth', 518, 731, 501, 238, 36, 13],
  mailbox: ['hearth', 1158, 546, 257, 422, 18, 8],
  lighthouse: ['wilds', 61, 0, 392, 500, 88, 16],
  palm_tree: ['wilds', 565, 12, 409, 488, 78, 17],
  tree_pine: ['wilds', 1070, 0, 423, 500, 97, 12],
  giant_mushroom_bg: ['wilds', 54, 541, 407, 437, 63, 17],
  mine_support: ['wilds', 521, 560, 485, 403, 94, 20],
  crystal_cluster: ['wilds', 1088, 536, 384, 433, 36, 13],
  lava_pillar: ['relics', 19, 28, 474, 447, 86, 15],
  ruin_pillar: ['relics', 574, 13, 364, 462, 53, 11],
  ruin_arch: ['relics', 1014, 20, 505, 455, 118, 27],
  lantern: ['relics', 85, 519, 296, 444, 25, 8],
  chest: ['relics', 560, 661, 399, 290, 23, 8],
  open: ['relics', 1077, 563, 381, 388, 23, 8],
};
const sheets = new Map<Sheet, HTMLImageElement>();
function load(key: Sheet) {
  if (typeof Image === 'undefined') return;
  let image = sheets.get(key);
  if (!image) {
    image = new Image();
    image.decoding = 'async';
    image.src = `${import.meta.env.BASE_URL}art/${key}.webp`;
    sheets.set(key, image);
  }
  return image;
}

export function preloadLandmarks(biome: BiomeId) {
  if (biome === 'farm') load('hearth');
  else if (biome !== 'ruins' && biome !== 'volcano') load('wilds');
  load('relics');
}

function windmill(ctx: Context, x: number, y: number, t: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * .46 + .6);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#432331'; ctx.fillRect(-1, -42, 3, 42);
    ctx.fillStyle = '#996042'; ctx.fillRect(0, -41, 1, 39);
    ctx.fillStyle = '#562f34'; ctx.fillRect(2, -40, 9, 26);
    ctx.fillStyle = '#f5cd87'; ctx.fillRect(2, -39, 8, 24);
    ctx.fillStyle = '#fff4c9'; ctx.fillRect(2, -39, 6, 24);
    ctx.fillStyle = '#c38b5f';
    for (let j = 0; j < 4; j++) ctx.fillRect(1, -39 + j * 6, 10, 1);
    ctx.fillStyle = '#6f3b35'; ctx.fillRect(8, -41, 1, 28);
    ctx.fillStyle = '#b74733'; ctx.fillRect(2, -38, 6, 3);
  }
  ctx.restore();
  ctx.fillStyle = '#512831'; ctx.fillRect(x - 4, y - 4, 9, 9);
  ctx.fillStyle = '#e8a44d'; ctx.fillRect(x - 3, y - 3, 7, 7);
  ctx.fillStyle = '#f9de8c'; ctx.fillRect(x - 2, y - 3, 4, 2);
  ctx.fillStyle = '#5e3433'; ctx.fillRect(x - 1, y, 3, 2);
}

function driftingSmoke(ctx: Context, x: number, y: number, t: number) {
  for (let i = 0; i < 6; i++) {
    const f = (t * .36 + i / 6) % 1;
    const r = 2 + Math.floor(f * 6);
    const px = Math.round(x + f * f * 25 + Math.sin(f * 9 + t) * 2);
    const py = Math.round(y - f * 43);
    ctx.globalAlpha = Math.max(0, (1 - f) * .44);
    ctx.fillStyle = '#fff6e1';
    ctx.fillRect(px - r + 1, py - r, r * 2 - 2, r * 2);
    ctx.fillRect(px - r - 1, py - r + 2, r * 2 + 2, r * 2 - 4);
  }
}

export function drawLandmark(ctx: Context, kind: Asset, x: number, y: number, t: number): boolean {
  const crop = props[kind];
  if (!crop) return false;
  const [key, sx, sy, sw, sh, width, offset] = crop;
  const image = load(key);
  if (!image?.complete || !image.naturalWidth) return false;
  const ratio = image.naturalWidth / 1536;
  const height = Math.round(width * sh / sw);
  const left = x + offset - Math.floor(width / 2);
  const top = y - height;
  if (top > 255 || y < -12) return true;
  const center = x + offset;
  ctx.save();
  if (kind === 'farmhouse') {
    driftingSmoke(ctx, left + 86, top + 4, t);
    ctx.globalAlpha = 1;
  }
  if (kind === 'lighthouse') {
    const end = Math.sin(t * .94) * 132;
    ctx.fillStyle = '#ffe79547';
    ctx.beginPath(); ctx.moveTo(center, top + 26); ctx.lineTo(center + end, top + 4);
    ctx.lineTo(center + end, top + 42); ctx.closePath(); ctx.fill();
  }
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(image, sx * ratio, sy * ratio, sw * ratio, sh * ratio, left, top, width, height);
  ctx.imageSmoothingEnabled = false;
  if (kind === 'windmill') windmill(ctx, center + 1, top + 56, t);
  else if (kind === 'lantern') drawPixelGlow(ctx, center + 8, top + 16, 15, 'honey', .32 + Math.sin(t * 4) * .09);
  else if (kind === 'mine_support') drawPixelGlow(ctx, center, top + 23, 21, 'honey', .26 + Math.sin(t * 4) * .05);
  else if (kind === 'ruin_arch') drawPixelGlow(ctx, center, top + 13, 23, 'aqua', .33 + Math.sin(t * 2) * .07);
  else if (kind === 'lighthouse') drawPixelGlow(ctx, center, top + 26, 23, 'honey', .38);
  else if (kind === 'tree_oak' || kind === 'tree_pine') {
    for (let i = 0; i < 4; i++) {
      const f = (t * .21 + i * .307) % 1;
      const px = Math.round(left + 10 + i * 16 + f * 23 + Math.sin(t * 1.8 + i * 2) * 6);
      const py = Math.round(top + 29 + (height - 31) * f);
      ctx.globalAlpha = Math.sin(f * Math.PI);
      drawPixelLine(ctx, px, py, px + 2, py + Math.round(Math.cos(f * 16)), kind === 'tree_oak' ? '#e6df63' : '#70dfad');
    }
  }
  ctx.restore();
  return true;
}
