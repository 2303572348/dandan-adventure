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
  flash = false,
  width = sprite.width,
  height = sprite.height
): void {
  const img = flash
    ? facing > 0
      ? sprite.flash
      : sprite.flashFlipped
    : facing > 0
      ? sprite.normal
      : sprite.flipped;
  if (width === sprite.width && height === sprite.height) ctx.drawImage(img, Math.round(x), Math.round(y));
  else ctx.drawImage(img, Math.round(x), Math.round(y), width, height);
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

const GLOW_COLORS = {
  honey: '255, 222, 127',
  aqua: '126, 231, 255',
  mint: '133, 251, 190',
  ember: '255, 139, 75',
  violet: '211, 158, 255',
};

const glowCache: Partial<Record<keyof typeof GLOW_COLORS, HTMLCanvasElement>> = {};

export function drawPixelGlow(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, radius: number,
  tone: keyof typeof GLOW_COLORS,
  opacity: number
): void {
  let glow = glowCache[tone];
  if (!glow) {
    glow = makeCanvas(48, 48);
    const light = glow.getContext('2d')!;
    const gradient = light.createRadialGradient(24, 24, 2, 24, 24, 24);
    const rgb = GLOW_COLORS[tone];
    gradient.addColorStop(0, `rgb(${rgb})`);
    gradient.addColorStop(0.48, `rgba(${rgb}, 0.43)`);
    gradient.addColorStop(1, `rgba(${rgb}, 0)`);
    light.fillStyle = gradient;
    light.fillRect(0, 0, 48, 48);
    glowCache[tone] = glow;
  }
  const alpha = ctx.globalAlpha;
  ctx.globalAlpha = alpha * opacity;
  const r = Math.round(radius);
  ctx.drawImage(glow, Math.round(x) - r, Math.round(y) - r, r * 2, r * 2);
  ctx.globalAlpha = alpha;
}

export function drawContactShadow(
  ctx: CanvasRenderingContext2D,
  center: number, floor: number, width: number, lift = 0
): void {
  const w = Math.max(4, Math.round(width * (1 - lift * 0.005)));
  const x = Math.round(center - w / 2);
  const y = Math.round(floor) - 1;
  const alpha = ctx.globalAlpha;
  ctx.globalAlpha *= Math.max(0, 1 - lift / 68);
  ctx.fillStyle = 'rgba(31, 21, 28, 0.21)';
  ctx.fillRect(x + 2, y - 1, w - 4, 4);
  ctx.fillRect(x, y, w, 2);
  ctx.fillStyle = 'rgba(31, 21, 28, 0.20)';
  ctx.fillRect(x + 2, y, w - 4, 2);
  ctx.globalAlpha = alpha;
}

export function drawItemWell(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number,
  fill = UI_COLORS.wellLight,
  active = false
): void {
  ctx.fillStyle = active ? '#9a531d' : UI_COLORS.wellDark;
  ctx.fillRect(x + 1, y, w - 2, h);
  ctx.fillRect(x, y + 1, w, h - 2);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = active ? '#fff3b7' : 'rgba(255, 245, 210, 0.32)';
  ctx.fillRect(x + 2, y + 2, w - 4, 1);
  ctx.fillStyle = 'rgba(59, 34, 22, 0.18)';
  ctx.fillRect(x + 2, y + h - 3, w - 4, 1);
}

export function drawPixelMeter(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number,
  ratio: number, fill: string, light: string, ticks = 0
): void {
  drawItemWell(ctx, x, y, w, h, '#644437');
  const width = w - 4;
  const inner = h - 4;
  const length = Math.round(width * Math.max(0, Math.min(1, ratio)));
  if (length > 0) {
    ctx.fillStyle = fill;
    ctx.fillRect(x + 2, y + 2, length, inner);
    ctx.fillStyle = light;
    ctx.fillRect(x + 2, y + 2, length, Math.max(1, Math.floor(inner / 4)));
    ctx.fillStyle = 'rgba(49, 21, 28, 0.23)';
    ctx.fillRect(x + 2, y + h - 4, length, 2);
  }
  ctx.fillStyle = 'rgba(33, 19, 21, 0.28)';
  for (let i = 1; i < ticks; i++) {
    ctx.fillRect(x + 2 + Math.round(width * i / ticks), y + h - 6, 1, 4);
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
  if (rw < 9 || rh < 9) return;

  // Drop shadow
  ctx.fillStyle = 'rgba(28, 14, 8, 0.35)';
  ctx.fillRect(rx + 3, ry + 4, rw - 2, rh - 1);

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

  ctx.fillStyle = UI_COLORS.woodGrain;
  for (let notch = 18; notch < rw - 18; notch += 44) {
    ctx.fillRect(rx + notch, ry + 2, 7 + (notch % 9), 1);
    ctx.fillRect(rx + notch + 4, ry + rh - 3, 9, 1);
  }

  // Inner recessed trim
  ctx.fillStyle = UI_COLORS.woodOutline;
  ctx.fillRect(rx + 3, ry + 3, rw - 6, rh - 6);

  // Parchment interior
  ctx.fillStyle = parchmentFill;
  ctx.fillRect(rx + 4, ry + 4, rw - 8, rh - 8);

  ctx.fillStyle = UI_COLORS.parchmentGlaze;
  ctx.fillRect(rx + 4, ry + 5, rw - 8, Math.min(6, rh - 9));
  ctx.fillStyle = 'rgba(102, 61, 33, 0.08)';
  ctx.fillRect(rx + 4, ry + rh - 7, rw - 8, 2);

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
  shadowColor = '#3a1d0f',
  maxWidth?: number,
  outline?: string
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  ctx.font = `bold ${size}px "Microsoft YaHei", "PingFang SC", monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3;
    if (maxWidth === undefined) ctx.strokeText(text, rx, ry);
    else ctx.strokeText(text, rx, ry, maxWidth);
  }
  if (shadowColor) {
    ctx.fillStyle = shadowColor;
    if (maxWidth === undefined) ctx.fillText(text, rx + 1, ry + 1);
    else ctx.fillText(text, rx + 1, ry + 1, maxWidth);
  }
  ctx.fillStyle = color;
  if (maxWidth === undefined) ctx.fillText(text, rx, ry);
  else ctx.fillText(text, rx, ry, maxWidth);
}
