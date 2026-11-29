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
  const y = Math.round(floor);
  const alpha = ctx.globalAlpha;
  ctx.globalAlpha = alpha * Math.max(0, Math.min(1, 1 - lift / 68));
  ctx.fillStyle = 'rgba(33, 20, 35, 0.12)';
  ctx.fillRect(Math.round(center - w * 0.34), y - 2, Math.round(w * 0.68), 5);
  ctx.fillStyle = 'rgba(33, 20, 35, 0.17)';
  ctx.fillRect(Math.round(center - w / 2), y - 1, w, 3);
  ctx.fillStyle = 'rgba(33, 20, 35, 0.21)';
  ctx.fillRect(Math.round(center - w * 0.38), y, Math.round(w * 0.76), 1);
  ctx.globalAlpha = alpha;
}

export function drawItemWell(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number,
  fill = UI_COLORS.wellLight,
  active = false
): void {
  if (w < 4 || h < 4) return;
  ctx.fillStyle = active ? '#9a531d' : UI_COLORS.wellDark;
  ctx.fillRect(x + 1, y, w - 2, h);
  ctx.fillRect(x, y + 1, w, h - 2);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = 'rgba(59, 34, 22, 0.26)';
  ctx.fillRect(x + 2, y + 2, w - 4, 1);
  ctx.fillRect(x + 2, y + 3, 1, Math.max(0, h - 6));
  ctx.fillStyle = active ? '#fff3b7' : 'rgba(255, 245, 210, 0.32)';
  ctx.fillRect(x + 2, y + h - 2, w - 4, 1);
  ctx.fillRect(x + w - 2, y + 2, 1, h - 4);
  if (w >= 7 && h >= 7) ctx.fillRect(x + w - 4, y + h - 4, 1, 1);
}

export function drawPixelMeter(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number,
  ratio: number, fill: string, light: string, ticks = 0
): void {
  if (w <= 4 || h <= 4) return;
  drawItemWell(ctx, x, y, w, h, '#644437');
  const width = w - 4;
  const inner = h - 4;
  const length = Math.round(width * Math.max(0, Math.min(1, ratio)));
  if (length > 0) {
    const gloss = Math.max(1, Math.floor(inner / 4));
    ctx.fillStyle = fill;
    ctx.fillRect(x + 2, y + 2, length, inner);
    ctx.fillStyle = light;
    ctx.fillRect(x + 2, y + 2, length, gloss);
    if (inner > 2) {
      const pulse = (1 + Math.sin(performance.now() / 340)) * 0.5;
      ctx.fillStyle = `rgba(255, 249, 224, ${0.10 + pulse * 0.18})`;
      ctx.fillRect(x + 2, y + 2 + gloss, length, 1);
      const tipWidth = Math.min(3, length);
      ctx.fillRect(x + 2 + length - tipWidth, y + 2, tipWidth, inner - 1);
      ctx.fillStyle = 'rgba(49, 21, 28, 0.27)';
      ctx.fillRect(x + 2, y + h - 3, length, 1);
    }
  }
  ctx.fillStyle = 'rgba(33, 19, 21, 0.28)';
  for (let i = 1; i < ticks; i++) {
    const tickHeight = Math.min(4, inner);
    ctx.fillRect(x + 2 + Math.round(width * i / ticks), y + h - 2 - tickHeight, 1, tickHeight);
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

  if (rw >= 16 && rh >= 16) {
    ctx.fillStyle = 'rgba(65, 34, 21, 0.16)';
    ctx.fillRect(rx + 4, ry + 5, 1, rh - 10);
    ctx.fillRect(rx + 5, ry + 5, rw - 10, 1);
    ctx.fillStyle = 'rgba(255, 248, 225, 0.22)';
    ctx.fillRect(rx + rw - 5, ry + 6, 1, rh - 11);

    ctx.fillStyle = 'rgba(112, 63, 29, 0.075)';
    for (let row = 10; row < rh - 8; row += 24) {
      for (let col = 9 + row % 11; col < rw - 9; col += 26) {
        ctx.fillRect(rx + col, ry + row + col % 3, 1 + (col + row) % 3, 1);
      }
    }
    if (rw >= 34 && rh >= 25) {
      ctx.fillRect(rx + rw - 17, ry + 7, 9, 1);
      ctx.fillRect(rx + rw - 12, ry + 8, 4, 1);
      ctx.fillRect(rx + rw - 9, ry + 9, 1, 4);
      ctx.fillStyle = 'rgba(255, 250, 231, 0.29)';
      ctx.fillRect(rx + rw - 16, ry + 6, 8, 1);
    }
  }

  for (const dx of [1, -1]) {
    for (const dy of [1, -1]) {
      const cx = dx === 1 ? rx + 2 : rx + rw - 3;
      const cy = dy === 1 ? ry + 2 : ry + rh - 3;
      if (rw >= 14 && rh >= 14) {
        ctx.fillStyle = UI_COLORS.woodDark;
        ctx.fillRect(cx + dx, cy, 1, 1);
        ctx.fillRect(cx, cy + dy, 1, 1);
        ctx.fillStyle = UI_COLORS.woodGrain;
        ctx.fillRect(cx + dx * 2, cy - dy, 2, 1);
      }
      ctx.fillStyle = UI_COLORS.woodLight;
      ctx.fillRect(cx, cy, 1, 1);
      ctx.fillStyle = '#fff2bc';
      ctx.fillRect(cx - 1, cy - 1, 1, 1);
    }
  }
}

const PIXEL_FONT_STACK = '"VT323", "Fusion Pixel 12px Monospaced zh_hans", "Microsoft YaHei", "PingFang SC", monospace';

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
  ctx.font = `bold ${size}px ${PIXEL_FONT_STACK}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  if (shadowColor) {
    ctx.fillStyle = shadowColor;
    if (maxWidth === undefined) ctx.fillText(text, rx + 1, ry + 1);
    else ctx.fillText(text, rx + 1, ry + 1, maxWidth);
  }
  if (outline) {
    ctx.fillStyle = outline;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        if (maxWidth === undefined) ctx.fillText(text, rx + dx, ry + dy);
        else ctx.fillText(text, rx + dx, ry + dy, maxWidth);
      }
    }
  }
  ctx.fillStyle = color;
  if (maxWidth === undefined) ctx.fillText(text, rx, ry);
  else ctx.fillText(text, rx, ry, maxWidth);
}

/** Draw one swing at a normalized progress from 0 (windup) to 1 (fade out). */
export function drawPixelSlashArc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1,
  progress: number,
  radius: number,
  coreColor: string,
  edgeColor: string,
  heavy = false
): void {
  if (![x, y, radius, progress].every(Number.isFinite) || radius <= 0) return;
  const phase = Math.max(0, Math.min(1, progress));
  if (phase === 0 || phase === 1) return;
  const end = -1.35 + phase * 2.6;
  const span = Math.min(heavy ? 2.5 : 2.1, end + 1.57);
  const steps = Math.max(2, Math.ceil(span * radius * 1.5));
  const width = Math.max(2, radius * (heavy ? 0.26 : 0.15));

  ctx.save();
  ctx.globalAlpha *= Math.min(1, phase * 8) * Math.min(1, (1 - phase) * 3);
  for (const core of [false, true]) {
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const angle = end - span * (1 - u);
      const dx = Math.cos(angle) * facing;
      const dy = Math.sin(angle);
      const thickness = Math.min(radius, 1 + width * Math.sin(u * Math.PI) * (0.5 + u * 0.5));
      if (core && thickness < 2) continue;
      const inner = radius - thickness * (core ? 0.59 : 1);
      const outer = radius - (core ? 1 : 0);
      drawPixelLine(ctx, x + dx * inner, y + dy * inner, x + dx * outer, y + dy * outer,
        core ? coreColor : edgeColor);
    }
  }
  for (let i = 0; i < (heavy ? 7 : 4); i++) {
    const angle = end - span * (0.08 + i * 0.12) - phase * 0.18;
    const distance = radius + 2 + i % 3 + phase * (4 + i % 2 * 4);
    const px = Math.round(x + facing * Math.cos(angle) * distance);
    const py = Math.round(y + Math.sin(angle) * distance);
    ctx.fillStyle = edgeColor;
    ctx.fillRect(px - 1, py, 3, 1);
    ctx.fillStyle = coreColor;
    ctx.fillRect(px, py - i % 2, 1, 1 + i % 2);
  }
  ctx.restore();
}

/** Supply points in order from the fading tail to the full-width head. */
export function drawPixelRibbonTrail(
  ctx: CanvasRenderingContext2D,
  points: Array<{ x: number; y: number }>,
  color: string,
  highlightColor: string,
  baseWidth = 5
): void {
  if (points.length < 2 || !Number.isFinite(baseWidth) || baseWidth <= 0 ||
      points.some((point) => !Number.isFinite(point.x) || !Number.isFinite(point.y))) return;

  const samples = [{ ...points[0], distance: 0 }];
  const append = (x: number, y: number) => {
    const previous = samples[samples.length - 1];
    samples.push({ x, y, distance: previous.distance + Math.hypot(x - previous.x, y - previous.y) });
  };

  // Round each turn through the midpoints of its neighboring segments.
  let start = points[0];
  for (let i = 1; i < points.length - 1; i++) {
    const corner = points[i];
    const next = points[i + 1];
    const end = { x: (corner.x + next.x) / 2, y: (corner.y + next.y) / 2 };
    const steps = Math.max(1, Math.ceil(Math.hypot(corner.x - start.x, corner.y - start.y) +
      Math.hypot(end.x - corner.x, end.y - corner.y)));
    for (let step = 1; step <= steps; step++) {
      const t = step / steps;
      const s = 1 - t;
      append(s * s * start.x + 2 * s * t * corner.x + t * t * end.x,
        s * s * start.y + 2 * s * t * corner.y + t * t * end.y);
    }
    start = end;
  }
  const head = points[points.length - 1];
  append(head.x, head.y);
  const total = samples[samples.length - 1].distance;
  if (total === 0) return;

  ctx.save();
  for (const highlight of [false, true]) {
    for (let i = 1; i < samples.length; i++) {
      const a = samples[i - 1];
      const b = samples[i];
      const steps = Math.max(1, Math.ceil(b.distance - a.distance));
      ctx.fillStyle = highlight ? highlightColor : color;
      for (let j = 0; j <= steps; j++) {
        const t = j / steps;
        const u = (a.distance + (b.distance - a.distance) * t) / total;
        const size = Math.max(1, Math.round(baseWidth * u));
        if (highlight && u < 0.25) continue;
        const px = Math.round(a.x + (b.x - a.x) * t - (size - 1) / 2);
        const py = Math.round(a.y + (b.y - a.y) * t - (size - 1) / 2);
        const stamp = highlight ? Math.max(1, Math.floor(size / 3)) : size;
        ctx.fillRect(px, py, stamp, stamp);
      }
    }
  }
  ctx.restore();
}
