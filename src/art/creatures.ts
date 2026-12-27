import type { EnemyKind, EnemyState, Facing, GameState } from '../game/types';
import { drawCut, loadSheet, type Cut } from './sheets';
import { drawPixelGlow } from './pixelRenderer';

type Family = 'sentinels' | 'titans' | 'monarch' | 'jellies' | 'critters';
// Bottom-centre pivot, with hand-aligned body centres for asymmetric poses.
type Sprite = readonly [x: number, y: number, w: number, h: number, height: number, pivot?: number];
const art: Record<Family, readonly Sprite[]> = {
  sentinels: [
    [52,29,300,289,41,202], [411,12,264,308,44,572], [785,37,391,282,38,981], [1215,75,288,246,35,1345],
    [17,376,348,250,32,185], [414,340,328,286,37,579], [768,392,408,234,30,947], [1177,402,341,227,30,1349],
    [43,661,283,348,40,197], [407,647,304,362,41,561], [757,676,370,325,38,941], [1182,691,298,309,36,1341],
  ],
  titans: [
    [74,111,373,356,37], [567,52,390,416,42], [1069,138,422,334,32],
    [31,645,439,275,30,264], [526,670,455,255,28,766], [1027,692,494,225,24,1277],
  ],
  monarch: [
    [107,23,320,271,37], [575,82,380,212,29], [1110,6,344,282,38,1300],
    [92,315,339,274,38], [581,363,378,226,31], [1103,308,360,281,39,1296],
    [39,632,419,328,41,274], [509,620,491,341,43,773], [1047,630,452,322,40,1326],
  ],
  jellies: [
    [95,91,222,239,17], [453,166,250,168,12], [856,21,209,300,20], [1231,90,217,240,17],
    [89,416,232,240,17], [448,488,263,168,12], [856,356,209,279,20], [1226,421,222,235,17],
    [90,731,237,258,19], [449,808,266,182,13], [851,682,216,296,21], [1228,737,226,252,18],
  ],
  critters: [
    [138,32,264,206,16], [630,13,286,225,18,744], [1138,35,317,204,16,1280],
    [141,285,272,203,16], [644,257,248,233,18], [1121,328,332,158,12,1267],
    [132,513,260,234,19,272], [609,563,311,186,15], [1143,564,284,141,12,1296],
    [112,780,265,221,18,260], [606,812,279,189,15,760], [1096,784,233,217,18,1235],
  ],
};
const families: Record<EnemyKind, Family> = {
  boss_scarecrow: 'sentinels', boss_crab: 'sentinels', boss_mushroom: 'sentinels',
  rock_golem: 'titans', boss_lava_lizard: 'titans', boss_slime: 'monarch',
  slime_green: 'jellies', slime_blue: 'jellies', lava_slime: 'jellies',
  crab: 'critters', beetle: 'critters', crow: 'critters', shroomling: 'critters',
};

export function preloadCreatures(s: GameState) {
  if (s.level.stageBossKind) {
    loadSheet(families[s.level.stageBossKind]);
    loadSheet('parry');
  }
  if (!s.isHomestead && !s.isBossRush && !s.trial) {
    loadSheet('jellies');
    loadSheet('critters');
  }
  if (s.level.xiaoJingTile || s.xiaoJingPos) loadSheet('xiaojing');
}

export function creaturePose(e: EnemyState): number {
  const windup = e.state === 'telegraph';
  const dash = e.state === 'charge';
  const recovering = e.state === 'recover';
  const open = e.state === 'staggered';
  const airborne = e.state === 'jump';
  switch (e.kind) {
    case 'slime_green': case 'slime_blue': case 'lava_slime': {
      const first = e.kind === 'slime_green' ? 0 : e.kind === 'slime_blue' ? 4 : 8;
      return first + (windup || (e.squashTimer > .1 && e.onGround) ? 1 : e.onGround ? 0 : e.vy < 0 ? 2 : 3);
    }
    case 'crab': return windup ? 1 : dash ? 2 : 0;
    case 'beetle': return windup ? 4 : dash ? 5 : 3;
    case 'crow': return dash ? 8 : windup ? 6 : 6 + Math.floor(e.animTime * 9) % 2;
    case 'shroomling': return windup ? 10 : recovering && e.stateTimer > 1.47 ? 11 : 9;
    case 'boss_scarecrow':
      return recovering ? 3 : windup && e.scarecrowAttack?.kind === 'toss' ? 1 : dash || windup ? 2 : 0;
    case 'boss_crab':
      return 4 + (open ? 3 : (windup && e.captainAttack?.kind === 'slam') || airborne ? 1 :
        dash || e.state === 'wave_windup' ? 2 : 0);
    case 'boss_mushroom':
      return 8 + (windup ? 1 : recovering ? (e.stateTimer > 1.1 ? 2 : 3) : 0);
    case 'rock_golem': return open ? 2 : windup || airborne ? 1 : 0;
    case 'boss_lava_lizard': return open || recovering ? 5 : windup || dash ? 4 : 3;
    case 'boss_slime': return (e.phase - 1) * 3 + (windup ? 1 : airborne || dash ? 2 : 0);
  }
}

type Ctx = CanvasRenderingContext2D;

export function drawBestiary(ctx: Ctx, e: EnemyState, cx: number, feet: number, size: number, facing: Facing) {
  const family = families[e.kind];
  const frame = art[family][creaturePose(e)];
  return drawCut(ctx, family, frame as Cut, cx, feet, facing,
    size * frame[3] / Math.max(frame[2], frame[3]), frame[5]);
}

export function drawCreature(ctx: Ctx, e: EnemyState, sx: number, sy: number, flash: boolean, t: number) {
  const family = families[e.kind];
  const frame = art[family][creaturePose(e)];
  const cx = sx + e.w / 2;
  const floor = sy + e.h;
  const hovering = e.kind === 'boss_mushroom' || (e.kind === 'boss_slime' && e.phase === 3 && e.state === 'hover_cast');
  const walking = e.onGround && Math.abs(e.vx) > 16 && e.state === 'patrol' && family !== 'jellies';
  const bob = hovering ? Math.sin(t * 5) * 1.35 : walking ? -Math.abs(Math.sin(e.animTime * 14)) * 1.2 : 0;
  const feet = floor + bob + (e.kind === 'crow' && frame[4] < 15 ? -2 : 0);
  const telegraph = e.state === 'telegraph' || e.state === 'wave_windup';
  const vulnerable = e.state === 'staggered' || e.state === 'recover' &&
    (e.kind === 'boss_scarecrow' || e.kind === 'boss_lava_lizard');
  if (!flash && (telegraph || vulnerable)) {
    drawPixelGlow(ctx, cx, sy + e.h / 2, Math.max(e.w, e.h) * .91, vulnerable ? 'aqua' : 'honey',
      .31 + .1 * Math.sin(t * 15));
  }
  if (flash) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
  }
  const drawn = drawCut(ctx, family, frame as Cut, cx, feet, e.facing, frame[4], frame[5]);
  if (flash) ctx.restore();
  if (!drawn || flash) return drawn;

  // Smaller creatures have no boss callout panel. Give wind-ups a consistent
  // shape and colour that remains visible against all six backgrounds.
  if (telegraph && (family === 'jellies' || family === 'critters')) {
    const x = Math.round(cx + e.w * .57 * e.facing);
    const y = Math.round(feet - frame[4] - 5);
    ctx.fillStyle = '#541b38';
    ctx.fillRect(x-2, y-4, 5, 10);
    ctx.fillStyle = '#ffd47b';
    ctx.fillRect(x-1, y-3, 3, 5); ctx.fillRect(x-1, y+3, 3, 2);
  }
  if (vulnerable) {
    const x = cx + (e.kind === 'rock_golem' ? 4 * e.facing : 0);
    const y = floor - (e.kind === 'boss_lava_lizard' ? 17 : e.kind === 'boss_scarecrow' ? 14 : 13);
    const r = 4 + Math.abs(Math.sin(t * 7)) * 1.25;
    ctx.save();
    ctx.translate(x, y); ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = '#fff7aa'; ctx.lineWidth = .65;
    ctx.strokeRect(-r, -r, 2*r, 2*r);
    ctx.restore();
  }
  return true;
}
