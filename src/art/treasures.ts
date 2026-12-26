import { drawCut, type Cut } from './sheets';

const items = {
  red: [70,57,280,255], glow: [449,58,282,255], golden: [826,56,285,255], bell: [1226,11,261,328],
  heart: [57,378,298,267], coin: [449,387,261,259], totem: [842,365,241,281], pumpkin: [1201,375,287,274],
  crate: [57,721,284,274], barrel: [446,708,264,299], fire: [803,691,312,308], embers: [1184,795,315,201],
} as const satisfies Record<string, Cut>;

export function drawTreasure(ctx: CanvasRenderingContext2D, key: keyof typeof items, x: number, feet: number, height: number) {
  return drawCut(ctx, 'treasures', items[key], x, feet, 1, height);
}

export function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, health: number) {
  if (health >= 2) return drawTreasure(ctx, 'heart', x + 13, y + 24, 24);
  ctx.save();
  ctx.globalAlpha *= .29;
  const drawn = drawTreasure(ctx, 'heart', x + 13, y + 24, 24);
  ctx.restore();
  if (drawn && health > 0) {
    ctx.save();
    ctx.beginPath(); ctx.rect(x - 2, y - 1, 15, 26); ctx.clip();
    drawTreasure(ctx, 'heart', x + 13, y + 24, 24);
    ctx.restore();
  }
  return drawn;
}
