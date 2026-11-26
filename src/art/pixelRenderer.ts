import { UI_COLORS } from './palette';

export interface BakedSprite {
  normal: HTMLCanvasElement;
  flipped: HTMLCanvasElement;
  flash: HTMLCanvasElement;
  flashFlipped: HTMLCanvasElement;
  width: number;
  height: number;
}

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function bakeSprite(
  rows: string[],
  palette: Record<string, string>
): BakedSprite {
  const height = rows.length;
  const width = rows.reduce((max, r) => Math.max(max, r.length), 0);

  const normal = makeCanvas(width, height);
  const flipped = makeCanvas(width, height);
  const flash = makeCanvas(width, height);
  const flashFlipped = makeCanvas(width, height);

  const nCtx = normal.getContext('2d')!;
  const fCtx = flipped.getContext('2d')!;
  const flCtx = flash.getContext('2d')!;
  const flfCtx = flashFlipped.getContext('2d')!;

  for (let y = 0; y < height; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const color = palette[ch];
      if (!color) continue;

      const fx = width - 1 - x;
      nCtx.fillStyle = color;
      nCtx.fillRect(x, y, 1, 1);

      fCtx.fillStyle = color;
      fCtx.fillRect(fx, y, 1, 1);

      flCtx.fillStyle = '#fff9e8';
      flCtx.fillRect(x, y, 1, 1);

      flfCtx.fillStyle = '#fff9e8';
      flfCtx.fillRect(fx, y, 1, 1);
    }
  }

  return { normal, flipped, flash, flashFlipped, width, height };
}

export function drawBakedSprite(
  ctx: CanvasRenderingContext2D,
  sprite: BakedSprite,
  x: number,
  y: number,
  facing: 1 | -1 = 1,
  flash = false
): void {
  const img = flash
    ? facing > 0
      ? sprite.flash
      : sprite.flashFlipped
    : facing > 0
      ? sprite.normal
      : sprite.flipped;
  ctx.drawImage(img, Math.round(x), Math.round(y));
}

export function drawPixelLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  thickness = 1
): void {
  let ix0 = Math.round(x0);
  let iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);

  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx - dy;

  ctx.fillStyle = color;
  while (true) {
    ctx.fillRect(ix0, iy0, thickness, thickness);
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = err * 2;
    if (e2 > -dy) {
      err -= dy;
      ix0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      iy0 += sy;
    }
  }
}

export function drawStardewPanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  parchmentFill = UI_COLORS.parchmentMid
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);

  // Drop shadow
  ctx.fillStyle = 'rgba(28, 14, 8, 0.35)';
  ctx.fillRect(rx + 2, ry + 2, rw, rh);

  // Outer dark walnut outline
  ctx.fillStyle = UI_COLORS.woodOutline;
  ctx.fillRect(rx + 1, ry, rw - 2, rh);
  ctx.fillRect(rx, ry + 1, rw, rh - 2);

  // Warm oak beveled border
  ctx.fillStyle = UI_COLORS.woodMid;
  ctx.fillRect(rx + 1, ry + 1, rw - 2, rh - 2);

  // Top & left bright bevel highlight
  ctx.fillStyle = UI_COLORS.woodShine;
  ctx.fillRect(rx + 2, ry + 1, rw - 4, 1);
  ctx.fillRect(rx + 1, ry + 2, 1, rh - 4);

  // Bottom & right wood shade
  ctx.fillStyle = UI_COLORS.woodDark;
  ctx.fillRect(rx + 2, ry + rh - 2, rw - 4, 1);
  ctx.fillRect(rx + rw - 2, ry + 2, 1, rh - 4);

  // Inner recessed trim
  ctx.fillStyle = UI_COLORS.woodOutline;
  ctx.fillRect(rx + 3, ry + 3, rw - 6, rh - 6);

  // Parchment interior
  ctx.fillStyle = parchmentFill;
  ctx.fillRect(rx + 4, ry + 4, rw - 8, rh - 8);

  // Soft parchment top highlight & bottom shade
  ctx.fillStyle = UI_COLORS.parchmentLight;
  ctx.fillRect(rx + 4, ry + 4, rw - 8, 1);
  ctx.fillStyle = UI_COLORS.parchmentDark;
  ctx.fillRect(rx + 4, ry + rh - 5, rw - 8, 1);

  // Corner gold rivets
  ctx.fillStyle = UI_COLORS.woodLight;
  ctx.fillRect(rx + 2, ry + 2, 1, 1);
  ctx.fillRect(rx + rw - 3, ry + 2, 1, 1);
  ctx.fillRect(rx + 2, ry + rh - 3, 1, 1);
  ctx.fillRect(rx + rw - 3, ry + rh - 3, 1, 1);
}

export function drawPixelText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  size = 10,
  align: CanvasTextAlign = 'left',
  shadowColor = '#3a1d0f'
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  ctx.font = `bold ${size}px "Microsoft YaHei", "PingFang SC", monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  if (shadowColor) {
    ctx.fillStyle = shadowColor;
    ctx.fillText(text, rx + 1, ry + 1);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, rx, ry);
}
