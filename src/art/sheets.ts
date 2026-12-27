import type { Facing } from '../game/types';

export type SheetName = 'dandan' | 'moves' | 'jett' | 'xiaojing' | 'sentinels' | 'titans' |
  'monarch' | 'jellies' | 'critters' | 'treasures' | 'parry';
export type Cut = readonly [left: number, top: number, w: number, h: number, ...metadata: number[]];

const sheets = new Map<SheetName, HTMLImageElement>();

export function loadSheet(sheet: SheetName) {
  if (typeof Image === 'undefined') return;
  let image = sheets.get(sheet);
  if (!image) {
    image = new Image();
    image.decoding = 'async';
    image.src = `${import.meta.env.BASE_URL}art/${sheet}.webp`;
    sheets.set(sheet, image);
  }
  return image;
}

/** The cut is defined on the 1536 px master. The file on the wire may be
 * smaller. Keep the same pivot and logical dimensions on every display. */
export function drawCut(
  ctx: CanvasRenderingContext2D, sheet: SheetName, cut: Cut,
  x: number, feet: number, facing: Facing, height: number, pivot = cut[0] + cut[2]/2,
): boolean {
  const image = loadSheet(sheet);
  if (!image?.complete || !image.naturalWidth) return false;
  const [left, top, w, h] = cut;
  const scale = height / h;
  const ratio = image.naturalWidth / 1536;
  const pad = 3;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.translate(x, feet);
  ctx.scale(facing, 1);
  ctx.drawImage(image, (left-pad)*ratio, (top-pad)*ratio, (w+2*pad)*ratio, (h+2*pad)*ratio,
    (left-pivot-pad)*scale, -(h+pad)*scale, (w+2*pad)*scale, (h+2*pad)*scale);
  ctx.restore();
  return true;
}
