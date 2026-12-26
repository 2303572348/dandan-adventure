import { isOneWayTile, isSolidTile } from '../game/physics';
import { TILE_SIZE, WORLD_VIEW_H, WORLD_VIEW_W, type BiomeId, type TileType } from '../game/types';
import { BIOME_PALETTES } from './palette';
import { drawPixelLine } from './pixelRenderer';

type Ctx = CanvasRenderingContext2D;
type Sheet = 'lowlands' | 'highlands' | 'ledges';
type Surface = { x: number; y: number; w: number; h: number; bridge: boolean };
type Material = {
  soil: [Sheet, number, number, string];
  ledge: [number, number, number, number, number];
};

// The artist's walkable edge is an explicit anchor. Decorative leaves, ropes
// and crystals outside that edge never affect the physics grid.
const materials: Record<BiomeId, Material> = {
  farm:    { soil: ['lowlands', 47, 338, '#260f23'], ledge: [21, 121, 722, 163, 160] },
  dock:    { soil: ['lowlands', 369, 677, '#2b162d'], ledge: [794, 154, 716, 146, 159] },
  forest:  { soil: ['lowlands', 735, 1022, '#100c2b'], ledge: [15, 467, 739, 124, 471] },
  mine:    { soil: ['highlands', 48, 338, '#090c2b'], ledge: [792, 467, 722, 122, 471] },
  volcano: { soil: ['highlands', 385, 677, '#200d22'], ledge: [19, 786, 731, 131, 791] },
  ruins:   { soil: ['highlands', 718, 1021, '#160b23'], ledge: [789, 762, 728, 157, 790] },
};
const textures = new Map<Sheet, HTMLImageElement>();
const surfaces = new WeakMap<TileType[][], Surface[]>();

function load(key: Sheet) {
  if (typeof Image === 'undefined') return;
  let image = textures.get(key);
  if (!image) {
    image = new Image();
    image.decoding = 'async';
    image.src = `${import.meta.env.BASE_URL}art/${key}.webp`;
    textures.set(key, image);
  }
  if (image.complete && image.naturalWidth) return image;
}

export function preloadTerrain(biome: BiomeId) {
  load(materials[biome].soil[0]);
  load('ledges');
}

/** Collapse solid columns into terraces, keeping gaps and underground rooms.
 * Switches replace the tiles array so newly built bridges get a fresh layout. */
export function terrainSurfaces(tiles: TileType[][]): Surface[] {
  const cached = surfaces.get(tiles);
  if (cached) return cached;
  const spans: Surface[] = [];
  for (let row = 0; row < tiles.length; row++) {
    let last: Surface | undefined;
    for (let tx = 0; tx < tiles[row].length; tx++) {
      const tile = tiles[row][tx];
      const bridge = isOneWayTile(tile);
      if (!bridge && (!isSolidTile(tile) || (row > 0 && isSolidTile(tiles[row - 1][tx])))) continue;
      let end = row + 1;
      if (!bridge) while (end < tiles.length && isSolidTile(tiles[end][tx])) end++;
      const x = tx * TILE_SIZE;
      const h = (end - row) * TILE_SIZE;
      if (last && last.x + last.w === x && last.h === h && last.bridge === bridge) {
        last.w += TILE_SIZE;
      } else {
        last = { x, y: row * TILE_SIZE, w: TILE_SIZE, h, bridge };
        spans.push(last);
      }
    }
  }
  surfaces.set(tiles, spans);
  return spans;
}

export function drawLedge(ctx: Ctx, biome: BiomeId, x: number, y: number, width: number) {
  const image = load('ledges');
  const [sx, sy, sw, sh, top] = materials[biome].ledge;
  if (!image) {
    ctx.fillStyle = '#462b36'; ctx.fillRect(x, y, width, 7);
    ctx.fillStyle = BIOME_PALETTES[biome].pebble; ctx.fillRect(x, y, width, 2);
    ctx.fillStyle = '#995a39'; ctx.fillRect(x, y + 2, width, 3);
    return;
  }
  const n = Math.max(1, Math.ceil(width / 137));
  const scale = Math.min(.15, Math.max(.097, width / n / sw));
  const offset = Math.round((top - sy) * scale);
  const restore = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = true;
  for (let i = 0; i < n; i++) {
    const left = Math.round(i * width / n);
    const right = Math.round((i + 1) * width / n);
    ctx.drawImage(image, sx, sy, sw, sh, x + left, y - offset, right - left, Math.round(sh * scale));
  }
  ctx.imageSmoothingEnabled = restore;
}

function fringe(ctx: Ctx, biome: BiomeId, x: number, y: number, w: number, start: number, t: number) {
  if (biome !== 'forest' && biome !== 'farm' && biome !== 'ruins') return;
  const p = BIOME_PALETTES[biome];
  for (let j = 4; j < w - 5; j += 11) {
    const seed = (Math.imul(start + j, 17027) ^ ((j + 41) * 5531 >>> 2)) >>> 0;
    const tx = x + j + seed % 5;
    if (tx < -4 || tx > WORLD_VIEW_W + 4 || seed % 5 < 2) continue;
    const height = 2 + seed % 3;
    const sw = Math.round(Math.sin(t * 2.6 + (start + j) * .11));
    drawPixelLine(ctx, tx, y, tx - 2 + sw, y - height, p.grassShade);
    drawPixelLine(ctx, tx, y, tx + sw, y - height - 1, p.grassMid);
    drawPixelLine(ctx, tx + 1, y, tx + 3 + sw, y - 2, p.grassMid);
    if (seed % 7 > 2) continue;
    ctx.fillStyle = biome === 'forest' ? '#7affeb' : seed % 2 ? '#fffce4' : '#ffe072';
    ctx.fillRect(tx + sw - 1, y - height - 1, 3, 1);
    ctx.fillRect(tx + sw, y - height - 2, 1, 3);
    ctx.fillStyle = biome === 'forest' ? '#fbffff' : '#f3a12f';
    ctx.fillRect(tx + sw, y - height - 1, 1, 1);
  }
}

export function drawTerrain(ctx: Ctx, biome: BiomeId, tiles: TileType[][], camX: number, camY: number, t: number) {
  const [sheet, top, bottom, deep] = materials[biome].soil;
  const image = load(sheet);
  const p = BIOME_PALETTES[biome];
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  for (const span of terrainSurfaces(tiles)) {
    const x = span.x - camX, y = span.y - camY;
    const { w, h } = span;
    if (x > WORLD_VIEW_W || x + w < 0 || y > WORLD_VIEW_H + 8 || y + h < -12) continue;
    if (span.bridge) {
      drawLedge(ctx, biome, x, y, w);
      continue;
    }
    const depth = 86;
    ctx.fillStyle = image ? deep : p.dirtDark;
    ctx.fillRect(x, y, w, h);
    if (image) {
      // Mirror each alternate length to make the two edge samples identical.
      // UVs are computed in world space so the whole floor stays still as the
      // camera crosses a repeat, including on the ultra-wide boss arenas.
      const repeat = 437;
      const offset = Math.floor(span.y * .67);
      const first = Math.floor((Math.max(camX, span.x) + offset) / repeat);
      const limit = Math.min(span.x + w, camX + WORLD_VIEW_W);
      const height = Math.min(depth, h);
      for (let i = first; i * repeat - offset < limit; i++) {
        const origin = i * repeat - offset;
        const l = Math.max(origin, span.x), r = Math.min(origin + repeat, span.x + w);
        const u = i % 2 ? origin + repeat - r : l - origin;
        ctx.save();
        ctx.translate((i % 2 ? r : l) - camX, y);
        if (i % 2) ctx.scale(-1, 1);
        ctx.drawImage(image, u * image.width / repeat, top, (r - l) * image.width / repeat,
          (bottom - top) * height / depth, 0, 0, r - l, height);
        ctx.restore();
      }
      const shade = ctx.createLinearGradient(0, y, 0, y + height);
      shade.addColorStop(0, '#18133200');
      shade.addColorStop(.4, '#160f2828');
      shade.addColorStop(1, h >= depth ? deep : '#1f102879');
      ctx.fillStyle = shade; ctx.fillRect(x, y, w, height);
    } else {
      ctx.fillStyle = p.grassShade; ctx.fillRect(x, y, w, 6);
      ctx.fillStyle = p.grassMid; ctx.fillRect(x, y, w, 4);
      ctx.fillStyle = p.grassTop; ctx.fillRect(x, y, w, 1);
    }
    // Dark lip on exposed cliff faces, but no vertical line in a valley.
    for (const dir of [-1, 1]) {
      const tx = (dir < 0 ? span.x : span.x + w) / TILE_SIZE + (dir < 0 ? -1 : 0);
      const edge = x + (dir < 0 ? 0 : w - 1);
      if (edge < -2 || edge > WORLD_VIEW_W + 2) continue;
      for (let j = 0; j < h; j += TILE_SIZE) {
        if (isSolidTile(tiles[(span.y + j) / TILE_SIZE][tx])) continue;
        ctx.fillStyle = '#210e2d9e'; ctx.fillRect(edge, y + j, 1, TILE_SIZE);
        ctx.fillStyle = '#ffc88344'; ctx.fillRect(edge - dir, y + j, 1, TILE_SIZE);
      }
    }
    if (h === TILE_SIZE) {
      ctx.fillStyle = '#1e1433ca'; ctx.fillRect(x, y + h - 1, w, 1);
    }
    fringe(ctx, biome, x, y, w, span.x, t);
  }
  ctx.restore();
}
