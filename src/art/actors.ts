import { getActiveWeapon } from '../game/combat';
import { ATTACK_DURATION, type CatState, type Facing, type GameState, type PlayerState } from '../game/types';
import { drawJettCostumeOverlay } from './bossAndCostumeArt';
import type { SpriteAtlas } from './sprites';

type Context = CanvasRenderingContext2D;
type Sheet = 'dandan' | 'moves' | 'jett' | 'xiaojing';
// Coordinates in the 1536×1024 master. The pivot follows the weight-bearing
// part of the body, not the centre of the rectangle (scarves and tails swing).
type Frame = readonly [x: number, y: number, width: number, height: number, pivot: number, anchorX: number, anchorY: number];
const frames: Record<Sheet, readonly Frame[]> = {
  // Anchor on the leading hand, in sheet coordinates.
  dandan: [
    [49,69,278,251,216,305,254], [436,91,268,229,595,681,267],
    [805,48,285,258,966,1068,146], [1182,80,285,231,1351,1443,231],
    [46,401,289,240,220,312,541], [430,400,289,248,604,698,538],
    [805,413,278,235,987,1058,587], [1185,395,286,250,1365,1451,545],
    [41,722,300,244,220,317,845], [431,734,285,245,604,697,877],
    [803,743,280,236,985,1052,922], [1185,723,292,254,1367,1456,861],
  ],
  moves: [
    [53,77,254,226,216,270,104], [425,91,301,209,598,703,212],
    [799,114,289,189,968,1064,277], [1178,74,284,228,1340,1437,105],
    [27,435,350,196,247,354,558], [448,376,248,243,600,664,597],
    [803,398,275,223,960,1052,488], [1183,432,267,203,1354,1393,612],
    [45,727,297,235,213,319,841], [429,727,263,235,599,661,889],
    [803,726,265,235,970,1041,849], [1176,726,287,237,1343,1435,791],
  ],
  // Anchor between the ears. Each outfit follows the head through the gallop.
  jett: [
    [66,78,300,238,221,278,115], [468,49,241,263,590,611,91],
    [815,113,281,199,950,993,150], [1197,55,261,257,1344,1355,93],
    [50,399,290,261,180,237,525], [433,359,297,301,599,622,396],
    [813,366,274,274,952,1000,467], [1161,409,339,200,1341,1394,468],
    [30,744,347,178,215,290,778], [418,743,330,218,599,655,783],
    [799,748,309,210,963,1013,786], [1165,724,339,233,1349,1411,757],
  ],
  xiaojing: [
    [117,18,310,459,282,0,0], [588,17,329,460,766,0,0],
    [1068,17,322,460,1240,0,0], [112,621,336,370,280,0,0],
    [588,527,312,464,764,0,0], [1071,524,319,408,1245,0,0],
  ],
};
const sheets = new Map<Sheet, HTMLImageElement>();

function load(sheet: Sheet) {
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

export function preloadActors() {
  load('dandan');
  load('jett');
  load('moves');
}

export function drawActor(
  ctx: Context, sheet: Sheet, index: number, x: number, feet: number, facing: Facing, height: number,
): boolean {
  const image = load(sheet);
  if (!image?.complete || !image.naturalWidth) return false;
  const [left, top, w, h, pivot] = frames[sheet][index];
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

export function catPose(cat: CatState): number {
  if (cat.hugTimer > 0) return 2;
  if (cat.teamMove?.kind === 'lift') return 5;
  if (cat.pounceTimer > 0 || cat.teamMove) return 7;
  if (cat.idleAction === 'loaf') return 2;
  if (cat.idleAction === 'stretch') return 4;
  if (cat.idleAction === 'groom') return cat.animTime % .8 > .55 ? 1 : 3;
  if (!cat.onGround) return cat.vy < 0 ? 5 : 6;
  if (Math.abs(cat.vx) > 14) return 8 + Math.floor(cat.animTime * 14) % 4;
  return cat.mood === 'scared' || cat.animTime % 7 > 4.7 ? 1 : 0;
}

export function drawCompanion(ctx: Context, cat: CatState, camX: number, camY: number) {
  const pose = catPose(cat);
  const [, top, , h, pivot, hairX, hairY] = frames.jett[pose];
  const scale = .069;
  const x = cat.x + cat.w / 2 - camX;
  const feet = cat.y + cat.h - camY - (cat.hugTimer > 0 ? 3 : pose === 8 ? 2 : 0);
  if (!drawActor(ctx, 'jett', pose, x, feet, cat.facing, h * scale)) return false;
  const lo = pose === 2;
  const headX = x + (hairX - pivot) * cat.facing * scale;
  const headY = feet - (top + h - hairY) * scale;
  drawJettCostumeOverlay(ctx, cat.costume, headX - (cat.facing > 0 ? 16 : 5),
    headY - (lo ? 4 : 2), cat, cat.animTime);
  return true;
}

type Pose = [sheet: 'dandan' | 'moves', frame: number, angle: number];
export function playerPose(p: PlayerState, landing: boolean, home: boolean): Pose {
  if (p.hurtTimer > 0) return ['moves', 6, -.52];
  if (p.hugTimer > 0) return ['moves', 8, 0];
  if (p.eatTimer > 0) return ['moves', 9, 0];
  if (p.dashTimer > 0) return ['moves', 4, .1];
  if (p.attackTimer > 0) {
    const weapon = getActiveWeapon(p);
    if (weapon !== 'hammer' && weapon !== 'sword') return ['moves', 1, 0];
    if (p.isDownSlash) return ['moves', 5, Math.PI / 2];
    const finisher = p.meleeComboStep === 3;
    const duration = weapon === 'hammer' ? .24 * (p.attackSpeedBuffTimer > 0 ? .8 : 1)
      : (finisher ? .26 : ATTACK_DURATION) * (p.attackSpeedBuffTimer > 0 ? .78 : 1);
    const u = Math.min(1, Math.max(0, 1 - p.attackTimer / duration));
    if (p.meleeComboStep === 2 && weapon === 'sword') {
      return ['moves', u < .17 ? 2 : u < .64 ? 1 : 3, .24 - 1.66 * u];
    }
    const swing = Math.min(1, u * 1.65);
    return ['moves', u < .16 ? 0 : u < .6 ? 1 : 2, -1.8 + swing * 1.94];
  }
  if (!p.onGround) return ['dandan', p.vy < 8 ? 2 : 3, p.vy < 0 ? -.9 : -.38];
  if (landing) return ['moves', 7, -.2];
  if (Math.abs(p.vx) > 10) return ['dandan', 4 + Math.floor(p.animTime * 15) % 8, -.58];
  if (p.hp <= 2 && !home) return ['moves', 10, 0];
  return ['dandan', p.animTime % 3.25 > 3.11 ? 1 : 0, -.94];
}

function melee(ctx: Context, p: PlayerState, angle: number) {
  const weapon = getActiveWeapon(p);
  const level = p.weaponLevels[weapon];
  const hammer = weapon === 'hammer';
  const awakened = level === 3;
  const length = hammer ? 13 : 11.5 + level * 1.35;
  ctx.rotate(angle);
  const border = '#432534';
  const dark = ['#985135', '#627e9c', '#e85326'][level - 1];
  const light = ['#f4bc65', '#d6f8ff', '#ffde52'][level - 1];
  ctx.lineJoin = 'round';
  ctx.fillStyle = border; ctx.fillRect(-3.2, -.85, hammer ? length + 3 : 6, 1.7);
  ctx.fillStyle = '#d08043'; ctx.fillRect(-3, -.4, hammer ? length + 2 : 6, .8);
  if (hammer) {
    ctx.fillStyle = border; ctx.fillRect(length-4, -6, 7, 12);
    ctx.fillStyle = dark; ctx.fillRect(length-3.2, -5.2, 5.4, 10.4);
    ctx.fillStyle = light; ctx.fillRect(length-3.2, -5.2, 5.4, 2.3); ctx.fillRect(length-3.2, 3.2, 5.4, 1.8);
    ctx.fillStyle = '#ffe18b'; ctx.fillRect(length-1.6, -1, 2, 2);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(2, -1.7); ctx.lineTo(length-2.6, -1.7);
  ctx.lineTo(length, 0); ctx.lineTo(length-2.6, 1.7); ctx.lineTo(2, 1.7);
  ctx.closePath();
  ctx.strokeStyle = border; ctx.lineWidth = 1.3; ctx.stroke();
  ctx.fillStyle = dark; ctx.fill();
  ctx.fillStyle = light;
  ctx.beginPath(); ctx.moveTo(2, -1.7); ctx.lineTo(length-2.6, -1.7); ctx.lineTo(length, 0);
  ctx.lineTo(2, .2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = awakened ? '#fffada' : '#fff1bf'; ctx.fillRect(3, -1.64, length - 6, .45);
  ctx.fillStyle = border; ctx.fillRect(1, -3.3, 2.7, 6.6);
  ctx.fillStyle = '#ffca5f'; ctx.fillRect(1.5, -2.8, 1.7, 5.6);
  ctx.fillStyle = '#954027'; ctx.fillRect(1.7, -.7, 1.35, 1.35);
}

export function drawHero(ctx: Context, atlas: SpriteAtlas, state: GameState, camX: number, camY: number,
  landing: boolean, pipeScale: number): boolean {
  const p = state.player;
  const [sheet, pose, angle] = playerPose(p, landing, state.isHomestead);
  const [, top, , h, pivot, handX, handY] = frames[sheet][pose];
  const scale = sheet === 'moves' ? .093 : .087;
  const unarmed = state.isHomestead || p.hugTimer > 0 || p.eatTimer > 0 ||
    p.hurtTimer > 0 || (sheet === 'moves' && pose >= 7) || state.mode === 'gameover';
  ctx.save();
  ctx.translate(p.x + p.w / 2 - camX, p.y + p.h - camY);
  ctx.scale(pipeScale, pipeScale);
  const drawn = drawActor(ctx, sheet, pose, 0, 0, p.facing, h * scale);
  if (drawn && !unarmed) {
    const weapon = getActiveWeapon(p);
    ctx.scale(p.facing, 1);
    ctx.translate((handX - pivot) * scale, (handY - top - h) * scale);
    if (weapon === 'sword' || weapon === 'hammer') {
      melee(ctx, p, angle);
      ctx.fillStyle = '#603342'; ctx.beginPath(); ctx.arc(0, 0, 1.93, 0, 2*Math.PI); ctx.fill();
      ctx.fillStyle = '#ffedcd'; ctx.beginPath(); ctx.arc(-.1, -.15, 1.5, 0, 2*Math.PI); ctx.fill();
    } else {
      ctx.drawImage(atlas.weapons[weapon].normal, -4, -10, 13, 13);
    }
  }
  ctx.restore();
  return drawn;
}
