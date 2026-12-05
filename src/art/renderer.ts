import {
  drawBiomeBackground, drawBiomeProp, drawBiomePropShadow, drawBiomeVignette,
  drawBiomeWeather, drawTerrainTile, drawWaterTile,
} from './biomeArt';
import {
  drawBossAttackMarkers,
  drawCrystalRoller,
  drawCustomBiomeBoss,
  drawGolemCore,
  drawJettCostumeOverlay,
} from './bossAndCostumeArt';
import {
  drawAchievementToastsHD,
  drawBlessingDraftModalHD,
  drawBossIntroLetterboxHD,
  drawHomesteadModalHD,
  drawUltimateCutinHD,
  UIButton,
} from './homesteadOverlays';
import {
  applyDynamicLightingAndBloom,
  drawForegroundParallaxSilhouettes,
  drawWaterAndLavaReflections,
} from './lightingPostFx';
import { BIOME_ATMOSPHERE, BIOME_PALETTES, BiomePalette, UI_COLORS } from './palette';
import {
  drawBakedSprite,
  drawContactShadow,
  drawItemWell,
  drawPixelGlow,
  drawPixelLine,
  drawPixelMeter,
  drawPixelRibbonTrail,
  drawPixelSlashArc,
  drawPixelText,
  drawStardewPanel,
} from './pixelRenderer';
import { getSpriteAtlas, SpriteAtlas } from './sprites';
import { BLESSING_MAP, hasBlessing } from '../game/blessings';
import { getActiveWeapon, isBossKind } from '../game/combat';
import { findNearbyHomesteadStation } from '../game/homestead';
import { ALL_LEVELS, getAdventureCheckpoint, getAdventureResumeIndex } from '../game/levels';
import { canRescueXiaoJing, findNearbyMailbox, isStageClueLocked } from '../game/mechanics';
import { MUSHROOM_INFO } from '../game/mushroomSystem';
import { getTileAt, isOneWayTile, isSolidTile } from '../game/physics';
import { getWeaponDisplayName } from '../game/saveSystem';
import { ALL_CLUE_IDS, CLUE_META, WEAPON_CATALOG } from '../game/story';
import {
  ATTACK_DURATION,
  BUFF_DURATION,
  COMBO_COUNTER_DECAY,
  DASH_COOLDOWN,
  DialogueLine,
  DialogueSpeaker,
  EnemyState,
  GameState,
  HD_HEIGHT,
  HD_WIDTH,
  MAX_MUSHROOM_POUCH,
  MovingPlatform,
  Rect,
  TILE_SIZE,
  TileType,
  WORLD_VIEW_H,
  WORLD_VIEW_W,
  WORLD_ZOOM,
} from '../game/types';

// Native 1280x720 click rectangles for Title Screen 6-stage free level select
export const TITLE_LEVEL_CARDS: Rect[] = [
  { x: 254, y: 130, w: 244, h: 56 },
  { x: 518, y: 130, w: 244, h: 56 },
  { x: 782, y: 130, w: 244, h: 56 },
  { x: 254, y: 196, w: 244, h: 56 },
  { x: 518, y: 196, w: 244, h: 56 },
  { x: 782, y: 196, w: 244, h: 56 },
];

export const TITLE_START_BTN: Rect = { x: 254, y: 266, w: 332, h: 48 };
export const TITLE_HOMESTEAD_BTN: Rect = { x: 602, y: 266, w: 252, h: 48 };
export const TITLE_BOSSRUSH_BTN: Rect = { x: 870, y: 266, w: 156, h: 48 };

function drawEnvelope(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#53302a';
  ctx.fillRect(0, 0, 13, 9);
  ctx.fillStyle = '#fff2c8';
  ctx.fillRect(1, 1, 11, 7);
  ctx.fillStyle = '#c68a61';
  ctx.fillRect(2, 2, 2, 1);
  ctx.fillRect(9, 2, 2, 1);
  ctx.fillRect(4, 3, 5, 1);
  ctx.fillStyle = '#b44346';
  ctx.fillRect(5, 4, 3, 3);
  ctx.restore();
}

function tileHash(x: number, y: number): number {
  return Math.abs(((x * 73856093) ^ (y * 19349663)) % 97);
}

function drawGlint(ctx: CanvasRenderingContext2D, x: number, y: number, arm: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(x - arm, y, arm * 2 + 1, 1);
  ctx.fillRect(x, y - arm, 1, arm * 2 + 1);
  ctx.fillStyle = '#fff8df';
  ctx.fillRect(x, y, 1, 1);
}

function drawRivet(ctx: CanvasRenderingContext2D, x: number, y: number, light: string): void {
  ctx.fillStyle = '#322532';
  ctx.fillRect(x, y, 2, 2);
  ctx.fillStyle = light;
  ctx.fillRect(x, y, 1, 1);
}

function drawMotionStreak(
  ctx: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number,
  width: number, color: string, opacity: number
): void {
  const length = Math.hypot(dx, dy);
  if (length < 1) return;
  const steps = Math.ceil(length);
  const alpha = ctx.globalAlpha;
  ctx.fillStyle = color;
  for (let i = steps; i > 0; i--) {
    const u = i / steps;
    const size = Math.max(1, Math.round(width * (1 - u)));
    ctx.globalAlpha = alpha * opacity * (1 - u * 0.9);
    ctx.fillRect(Math.round(x - dx * u - (size - 1) / 2), Math.round(y - dy * u - (size - 1) / 2), size, size);
  }
  ctx.globalAlpha = alpha;
}

function wrapChineseText(text: string, maxCharsPerLine: number): string[] {
  const noStartPunct = new Set(['，', '。', '！', '？', '、', '：', '；', '”', '）', '》', '…']);
  const lines: string[] = [];
  let cur = '';
  let units = 0;
  for (const ch of text) {
    const w = ch.charCodeAt(0) > 127 ? 1 : 0.56;
    if (units + w > maxCharsPerLine && cur.length > 0 && !noStartPunct.has(ch)) {
      lines.push(cur);
      cur = ch;
      units = w;
    } else {
      cur += ch;
      units += w;
    }
  }
  if (cur.length > 0) lines.push(cur);
  return lines;
}

export class GameRenderer {
  private atlas: SpriteAtlas;
  private minimapTerrain?: { tiles: GameState['tiles']; canvas: HTMLCanvasElement };
  private trackedPlayer: GameState['player'] | null = null;
  private footfall = {
    time: 0, x: 0, y: 0, vy: 0, grounded: false,
    burstTime: -Infinity, burstX: 0, burstY: 0, landed: false, strength: 0,
  };
  public interactiveButtons: UIButton[] = [];
  public screenShakeEnabled = true;

  constructor() {
    this.atlas = getSpriteAtlas();
  }

  public render(ctx: CanvasRenderingContext2D, state: GameState, touchMode = false): void {
    this.interactiveButtons = [];

    this.trackPlayerFootfall(state);
    const palette = BIOME_PALETTES[state.level.biome];
    const t = state.elapsedTime;

    let shakeX = 0;
    let shakeY = 0;
    if (this.screenShakeEnabled && state.mode !== 'paused' && state.shakeTimer > 0) {
      const mag = state.shakeIntensity * Math.min(1, state.shakeTimer * 6);
      shakeX = Math.round((Math.random() - 0.5) * 2 * mag);
      shakeY = Math.round((Math.random() - 0.5) * 2 * mag);
    }

    const camX = Math.round(state.cameraX) + shakeX;
    const camY = Math.round(state.cameraY) + shakeY;

    // ========================================================
    // PASS A: 3x Zoomed Crisp Pixel-Art World Space
    // ========================================================
    ctx.save();
    ctx.scale(WORLD_ZOOM, WORLD_ZOOM);
    ctx.imageSmoothingEnabled = false;

    drawBiomeBackground(ctx, state.level.biome, palette, camX, t, camY);

    for (const prop of state.level.props) {
      if (prop.layer === 'back') {
        drawBiomeProp(ctx, prop, camX, camY, state.level.biome, t);
      }
    }

    this.drawUpdrafts(ctx, state, camX, camY, t);
    this.drawTilemap(ctx, state, palette, camX, camY, t);
    drawWaterAndLavaReflections(ctx, state, palette, camX, camY, t);
    this.drawMovingPlatforms(ctx, state, camX, camY);
    for (const prop of state.level.props) {
      if (prop.layer === 'back') drawBiomePropShadow(ctx, prop, camX, camY);
    }
    this.drawEntityShadows(ctx, state, camX, camY);
    drawBossAttackMarkers(ctx, state, camX, camY);
    this.drawSwitches(ctx, state, camX, camY, t);
    this.drawPipesAndSpikes(ctx, state, camX, camY, t);
    this.drawBreakables(ctx, state, camX, camY, t);
    this.drawCheckpoints(ctx, state, camX, camY, t);
    this.drawSealPedestal(ctx, state, camX, camY, t);
    this.drawWeaponPedestals(ctx, state, camX, camY, t);
    this.drawChestsAndTotems(ctx, state, camX, camY, t);
    this.drawClues(ctx, state, camX, camY, t);
    this.drawMushrooms(ctx, state, camX, camY, t);
    this.drawXiaoJing(ctx, state, camX, camY, t);

    this.drawFootfall(ctx, state, camX, camY);
    this.drawCatJett(ctx, state, camX, camY, t);
    this.drawDandan(ctx, state, camX, camY);
    this.drawEnemies(ctx, state, camX, camY, t);
    this.drawProjectiles(ctx, state, camX, camY, t);
    this.drawSlashes(ctx, state, camX, camY);

    for (const prop of state.level.props) {
      if (prop.layer === 'front') {
        drawBiomePropShadow(ctx, prop, camX, camY);
        drawBiomeProp(ctx, prop, camX, camY, state.level.biome, t);
      }
    }

    this.drawParticles(ctx, state, camX, camY);
    drawBiomeWeather(ctx, state.level.biome, camX, t, camY);
    applyDynamicLightingAndBloom(ctx, state, palette, camX, camY, t);
    drawForegroundParallaxSilhouettes(ctx, state.level.biome, palette, camX, camY, t);
    drawBiomeVignette(ctx, state.level.biome);

    ctx.restore();

    // ========================================================
    // PASS B: Native 1280x720 Razor-Sharp HD UI & Typography Space!
    // ========================================================
    ctx.imageSmoothingEnabled = false;

    if (state.warpFlashTimer > 0) {
      ctx.fillStyle = `rgba(255, 252, 224, ${Math.min(0.65, state.warpFlashTimer * 2.2)})`;
      ctx.fillRect(0, 0, HD_WIDTH, HD_HEIGHT);
    }

    this.drawWorldPromptsHD(ctx, state, camX, camY, t, touchMode);
    this.drawFloatingTextsHD(ctx, state, camX, camY);

    if (state.totemOverlayTimer > 0) {
      this.drawTotemReviveOverlayHD(ctx, state);
    }

    if (state.mode !== 'title') {
      this.drawHudHD(ctx, state, t, touchMode);
      if (state.isHomestead) {
        this.drawHomesteadBannerCardHD(ctx, state);
      } else {
        this.drawMinimapHD(ctx, state, t);
        this.drawComboCounterHD(ctx, state, t);
      }
    }
    drawUltimateCutinHD(ctx, this.atlas, state);
    drawBossIntroLetterboxHD(ctx, state);
    if (state.dialogueQueue.length > 0 && state.mode === 'playing') {
      this.drawDialogueBoxHD(ctx, state, t, touchMode);
    }
    if (state.journalOpen && state.mode === 'playing') {
      this.drawJournalOverlayHD(ctx, state);
    }
    if (state.blessingChoices.length > 0 && state.mode === 'playing') {
      drawBlessingDraftModalHD(ctx, state, this.interactiveButtons);
    }
    if (state.homesteadModal !== null && state.mode === 'playing') {
      drawHomesteadModalHD(ctx, this.atlas, state, this.interactiveButtons);
    }
    this.drawOverlaysHD(ctx, state, t, touchMode);
    drawAchievementToastsHD(ctx, state);
  }

  // ---------------- WORLD SPACE HELPERS (scaled 3x) ----------------

  private drawTilemap(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    p: BiomePalette,
    camX: number,
    camY: number,
    t: number
  ): void {
    const { tiles } = state;
    const { widthTiles, heightTiles } = state.level;
    const minTx = Math.max(0, Math.floor(camX / TILE_SIZE) - 1);
    const maxTx = Math.min(widthTiles - 1, Math.ceil((camX + WORLD_VIEW_W) / TILE_SIZE) + 1);
    const minTy = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
    const maxTy = Math.min(heightTiles - 1, Math.ceil((camY + WORLD_VIEW_H) / TILE_SIZE) + 1);

    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const tile = tiles[ty][tx];
        if (tile === TileType.Air) continue;

        const sx = tx * TILE_SIZE - camX;
        const sy = ty * TILE_SIZE - camY;
        const above = ty > 0 ? tiles[ty - 1][tx] : TileType.Air;
        const left = tx > 0 ? tiles[ty][tx - 1] : TileType.Ground;
        const right = tx < widthTiles - 1 ? tiles[ty][tx + 1] : TileType.Ground;
        const h = tileHash(tx, ty);

        if (tile === TileType.Ground || tile === TileType.Brick) {
          const below = getTileAt(tiles, tx, ty + 1);
          drawTerrainTile(ctx, state.level.biome, p, tile, sx, sy, ty, h,
            !isSolidTile(above), !isSolidTile(left), !isSolidTile(right), !isSolidTile(below), {
              tl: isSolidTile(getTileAt(tiles, tx - 1, ty - 1)),
              tr: isSolidTile(getTileAt(tiles, tx + 1, ty - 1)),
              bl: isSolidTile(getTileAt(tiles, tx - 1, ty + 1)),
              br: isSolidTile(getTileAt(tiles, tx + 1, ty + 1)),
              topIsBrick: isSolidTile(above) ? above === TileType.Brick : undefined,
            });
        } else if (tile === TileType.OneWayWood) {
          ctx.fillStyle = '#3f2010';
          ctx.fillRect(sx, sy, TILE_SIZE, 7);
          ctx.fillStyle = '#c88340';
          ctx.fillRect(sx, sy + 1, TILE_SIZE, 2);
          ctx.fillStyle = '#995a28';
          ctx.fillRect(sx, sy + 3, TILE_SIZE, 2);
          ctx.fillStyle = '#6c3b19';
          ctx.fillRect(sx, sy + 5, TILE_SIZE, 1);
          ctx.fillStyle = '#4f2914';
          ctx.fillRect(sx + 7, sy + 1, 1, 5);
          ctx.fillRect(sx + 15, sy + 1, 1, 5);
          ctx.fillStyle = '#f2cc85';
          ctx.fillRect(sx + 2, sy + 2, 1, 1);
          ctx.fillRect(sx + 10, sy + 2, 1, 1);
          ctx.fillRect(sx + 1, sy + 1, 5, 1);
          ctx.fillRect(sx + 9, sy + 1, 5, 1);
          drawRivet(ctx, sx + 4, sy + 4, '#d59a5d');
          drawRivet(ctx, sx + 12, sy + 4, '#d59a5d');
          if (left !== TileType.OneWayWood) {
            ctx.fillStyle = '#693919';
            ctx.fillRect(sx + 2, sy + 7, 3, 7);
          }
          if (right !== TileType.OneWayWood) {
            ctx.fillStyle = '#693919';
            ctx.fillRect(sx + TILE_SIZE - 5, sy + 7, 3, 7);
          }
        } else if (tile === TileType.OneWayMushroom) {
          const isLeftEnd = left !== TileType.OneWayMushroom;
          const isRightEnd = right !== TileType.OneWayMushroom;
          ctx.fillStyle = '#2d1c45';
          ctx.fillRect(sx + (isLeftEnd ? 1 : 0), sy, TILE_SIZE - (isLeftEnd ? 1 : 0) - (isRightEnd ? 1 : 0), 8);
          ctx.fillStyle = '#8b68d4';
          ctx.fillRect(sx + (isLeftEnd ? 2 : 0), sy + 1, TILE_SIZE - (isLeftEnd ? 2 : 0) - (isRightEnd ? 2 : 0), 4);
          ctx.fillStyle = '#6141a8';
          ctx.fillRect(sx + (isLeftEnd ? 2 : 0), sy + 5, TILE_SIZE - (isLeftEnd ? 2 : 0) - (isRightEnd ? 2 : 0), 2);
          ctx.fillStyle = '#9bf7ff';
          ctx.fillRect(sx + 3 + (h % 4), sy + 2, 3, 2);
          ctx.fillRect(sx + 11, sy + 3, 2, 2);
          ctx.fillStyle = '#dfd0f0';
          ctx.fillRect(sx + (isLeftEnd ? 3 : 0), sy + 7, TILE_SIZE - (isLeftEnd ? 3 : 0) - (isRightEnd ? 3 : 0), 2);
          ctx.fillStyle = '#b394e8';
          ctx.fillRect(sx + (isLeftEnd ? 3 : 0), sy + 1, TILE_SIZE - (isLeftEnd ? 3 : 0) - (isRightEnd ? 3 : 0), 1);
          ctx.fillStyle = '#876bab';
          ctx.fillRect(sx + 5, sy + 7, 1, 2);
          ctx.fillRect(sx + 10, sy + 7, 1, 2);
          if (h % 4 === 0 && Math.sin(t * 3 + h) > 0.45) {
            drawGlint(ctx, sx + 6, sy + 2, 1, '#9bf7ff');
          }
        } else if (tile === TileType.Water) {
          drawWaterTile(ctx, p, sx, sy, tx, h, t, above !== TileType.Water, isSolidTile(left), isSolidTile(right));
        } else if (tile === TileType.Lava) {
          // Bubbling incandescent molten lava!
          ctx.fillStyle = '#b52218';
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          if (above !== TileType.Lava) {
            const wave = Math.round(Math.sin(t * 4.2 + tx * 1.3) * 1);
            ctx.fillStyle = '#ff6b1a';
            ctx.fillRect(sx, sy + 2 + wave, TILE_SIZE, TILE_SIZE - 2 - wave);
            ctx.fillStyle = '#ffe566';
            ctx.fillRect(sx, sy + 2 + wave, TILE_SIZE, 2);
            const bubble = Math.sin(t * 5 + tx * 2.7);
            if (bubble > 0.4) {
              ctx.fillStyle = '#fff9c4';
              ctx.fillRect(sx + 5 + (h % 6), sy + wave, 3, 2);
            }
          } else {
            ctx.fillStyle = '#eb4e1c';
            ctx.fillRect(sx + ((tx * 7) % 8), sy + 5, 6, 2);
          }
        }
      }
    }
  }

  private drawUpdrafts(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    camX: number,
    camY: number,
    t: number
  ): void {
    for (const z of state.updrafts) {
      const sx = Math.round(z.x - camX);
      const sy = Math.round(z.y - camY);
      if (sx + z.w < -20 || sx > WORLD_VIEW_W + 20) continue;

      const tint =
        z.style === 'heat'
          ? 'rgba(255, 165, 82, 0.14)'
          : z.style === 'steam'
            ? 'rgba(180, 238, 255, 0.14)'
            : 'rgba(220, 252, 255, 0.13)';
      const lineColor =
        z.style === 'heat' ? '#ffd073' : z.style === 'steam' ? '#c9f5ff' : '#ffffff';

      ctx.fillStyle = tint;
      ctx.fillRect(sx, sy, z.w, z.h);

      // Animated rising wind ribbons!
      ctx.fillStyle = lineColor;
      for (let i = 0; i < 4; i++) {
        const lx = sx + 5 + Math.round(((z.w - 10) * i) / 3);
        const rise = ((t * 75 + i * 29) % z.h);
        const ly = Math.round(sy + z.h - rise);
        ctx.globalAlpha = 0.65;
        ctx.fillRect(lx, ly, 2, 10);
      }
      ctx.globalAlpha = 1;
    }
  }

  private drawMovingPlatforms(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    camX: number,
    camY: number
  ): void {
    for (const mp of state.movingPlatforms) {
      const sx = Math.round(mp.x - camX);
      const sy = Math.round(mp.y - camY);
      if (mp.style === 'minecart') this.drawMinecartRail(ctx, mp, camX, camY);
      if (sx + mp.w < -20 || sx > WORLD_VIEW_W + 20) continue;
      if (mp.style === 'minecart') {
        this.drawMinecart(ctx, mp, sx, sy);
        continue;
      }

      const topC =
        mp.style === 'obsidian'
          ? '#755e70'
          : mp.style === 'raft'
            ? '#e0a55a'
            : '#cf8b44';
      const bodyC = mp.style === 'obsidian' ? '#423040' : '#945628';
      const trimC = mp.style === 'obsidian' ? '#ff7b29' : '#ffe078';

      ctx.fillStyle = '#29150c';
      ctx.fillRect(sx, sy, mp.w, mp.h);
      ctx.fillStyle = topC;
      ctx.fillRect(sx + 1, sy + 1, mp.w - 2, 3);
      ctx.fillStyle = bodyC;
      ctx.fillRect(sx + 1, sy + 4, mp.w - 2, mp.h - 5);
      ctx.fillStyle = trimC;
      ctx.fillRect(sx + 3, sy + 3, 2, 2);
      ctx.fillRect(sx + mp.w - 5, sy + 3, 2, 2);
    }
  }

  private drawMinecartRail(
    ctx: CanvasRenderingContext2D,
    cart: MovingPlatform,
    camX: number,
    camY: number,
  ): void {
    const x0 = cart.startX + cart.w / 2 - camX;
    const x1 = cart.endX + cart.w / 2 - camX;
    if (Math.max(x0, x1) < -30 || Math.min(x0, x1) > WORLD_VIEW_W + 30) return;
    const y0 = cart.startY + cart.h + 7 - camY;
    const y1 = cart.endY + cart.h + 7 - camY;
    const stops = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 12));
    for (let i = 0; i <= stops; i++) {
      const x = Math.round(x0 + (x1 - x0) * i / stops);
      const y = Math.round(y0 + (y1 - y0) * i / stops);
      ctx.fillStyle = '#3a2f46';
      ctx.fillRect(x - 3, y - 1, 7, 8);
      ctx.fillStyle = '#765464';
      ctx.fillRect(x - 2, y + 4, 6, 2);
    }
    drawPixelLine(ctx, x0, y0 + 2, x1, y1 + 2, '#44445d', 2);
    drawPixelLine(ctx, x0, y0, x1, y1, '#8b7e95', 2);
  }

  private drawMinecart(ctx: CanvasRenderingContext2D, cart: MovingPlatform, x: number, y: number): void {
    const w = cart.w;
    const wheelY = y + cart.h + 5;
    for (const wheelX of [x + 10, x + w - 10]) {
      ctx.fillStyle = '#201f32';
      ctx.fillRect(wheelX - 4, wheelY - 3, 8, 7);
      ctx.fillRect(wheelX - 3, wheelY - 4, 6, 9);
      ctx.fillStyle = '#9484a6';
      ctx.fillRect(wheelX - 3, wheelY - 2, 6, 5);
      const turn = cart.x / 4;
      ctx.fillStyle = '#ffcc8a';
      ctx.fillRect(wheelX + Math.round(Math.cos(turn)), wheelY + Math.round(Math.sin(turn)), 2, 2);
    }
    ctx.fillStyle = '#27283c';
    ctx.fillRect(x, y, w, 5);
    ctx.fillRect(x + 3, y + 4, w - 6, cart.h - 1);
    ctx.fillStyle = '#aa9bb8';
    ctx.fillRect(x + 1, y + 1, w - 2, 2);
    ctx.fillStyle = '#dfc7c9';
    ctx.fillRect(x + 3, y + 1, w - 10, 1);
    ctx.fillStyle = '#645d83';
    ctx.fillRect(x + 5, y + 5, w - 10, cart.h - 4);
    ctx.fillStyle = '#423951';
    ctx.fillRect(x + 5, y + cart.h - 1, w - 10, 2);
    ctx.fillRect(x + w - 8, y + 5, 3, cart.h - 5);
    drawPixelLine(ctx, x + 5, y + 4, x + 8, y + cart.h, '#ad8dac');
    drawPixelLine(ctx, x + w - 6, y + 4, x + w - 9, y + cart.h, '#40354b');
    for (let i = 10; i < w - 7; i += 8) drawRivet(ctx, x + i, y + 6, '#eebf82');
    drawPixelGlow(ctx, x + w / 2, y + 6, 9, 'honey', 0.26);
    ctx.fillStyle = '#fbc787';
    ctx.fillRect(Math.round(x + w / 2) - 2, y + 4, 4, 3);
  }

  private drawSwitches(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    camX: number,
    camY: number,
    t: number
  ): void {
    for (const sw of state.switches) {
      const sx = Math.round(sw.x - camX);
      const sy = Math.round(sw.y - camY);
      if (sx < -30 || sx > WORLD_VIEW_W + 30) continue;

      drawContactShadow(ctx, sx + sw.w / 2, sy + sw.h, sw.w + 3);
      const capY = sy + (sw.pressed ? 2 : 0);
      const light = sw.pressed ? '#b8ffa6' : '#ffb8a6';
      drawPixelGlow(ctx, sx + sw.w / 2, capY + 1, 10, sw.pressed ? 'mint' : 'ember',
        0.17 + Math.sin(t * 6 + sw.x) * 0.05);
      ctx.fillStyle = '#3b241c';
      ctx.fillRect(sx, sy + 2, sw.w, 4);
      ctx.fillStyle = '#966845';
      ctx.fillRect(sx + 1, sy + 4, sw.w - 2, 1);
      ctx.fillStyle = sw.pressed ? '#57c94f' : '#e84848';
      ctx.fillRect(sx + 2, capY, sw.w - 4, sw.pressed ? 2 : 4);
      ctx.fillStyle = light;
      ctx.fillRect(sx + 3, capY, sw.w - 6, 1);
      drawRivet(ctx, sx + 1, sy + 4, '#e3b47e');
      drawRivet(ctx, sx + sw.w - 3, sy + 4, '#e3b47e');
    }
  }

  private drawPipesAndSpikes(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    camX: number,
    camY: number,
    t: number
  ): void {
    // 1. Classic Mario Warp Pipes!
    for (const pipe of state.pipes) {
      const sx = Math.round(pipe.x - camX);
      const sy = Math.round(pipe.y - camY);
      if (sx < -40 || sx > WORLD_VIEW_W + 40) continue;

      const colors =
        pipe.style === 'copper'
          ? { out: '#1b3d3b', dark: '#276b63', mid: '#3fa396', light: '#8cf5de' }
          : pipe.style === 'stone'
            ? { out: '#27293b', dark: '#545b78', mid: '#7d85a6', light: '#c4ccf0' }
            : pipe.style === 'obsidian'
              ? { out: '#1d1021', dark: '#4a2640', mid: '#783c54', light: '#ff9c59' }
              : { out: '#183d1a', dark: '#2e7d32', mid: '#4ec447', light: '#b5ff8a' };

      // Pipe shaft
      ctx.fillStyle = colors.out;
      ctx.fillRect(sx + 2, sy + 7, pipe.w - 4, pipe.h - 7);
      ctx.fillStyle = colors.mid;
      ctx.fillRect(sx + 3, sy + 7, pipe.w - 6, pipe.h - 7);
      ctx.fillStyle = colors.light;
      ctx.fillRect(sx + 5, sy + 7, 3, pipe.h - 7);
      ctx.fillStyle = colors.dark;
      ctx.fillRect(sx + pipe.w - 7, sy + 7, 4, pipe.h - 7);

      // Flared Mario Pipe Rim
      ctx.fillStyle = colors.out;
      ctx.fillRect(sx, sy, pipe.w, 8);
      ctx.fillStyle = colors.mid;
      ctx.fillRect(sx + 1, sy + 1, pipe.w - 2, 6);
      ctx.fillStyle = colors.light;
      ctx.fillRect(sx + 3, sy + 1, 4, 6);
      ctx.fillStyle = colors.dark;
      ctx.fillRect(sx + pipe.w - 5, sy + 1, 4, 6);
      ctx.fillRect(sx + 4, sy + 8, pipe.w - 8, 2);
      ctx.fillRect(sx + 3, sy + pipe.h - 3, pipe.w - 6, 2);
      ctx.fillStyle = colors.out;
      ctx.fillRect(sx + 8, sy + 2, pipe.w - 16, 3);
      ctx.fillStyle = colors.light;
      ctx.fillRect(sx + 8, sy + 1, pipe.w - 16, 1);
      ctx.fillRect(sx + 8, sy + 5, pipe.w - 16, 1);
      drawRivet(ctx, sx + 3, sy + 4, colors.light);
      drawRivet(ctx, sx + pipe.w - 5, sy + 4, colors.light);

      // Subtle bobbing golden down arrow over pipe rim!
      const bob = Math.round(Math.sin(t * 5) * 2);
      drawPixelGlow(ctx, sx + pipe.w / 2, sy - 3 + bob, 11, 'honey', 0.19 + bob * 0.035);
      ctx.fillStyle = '#ffe56b';
      ctx.fillRect(sx + pipe.w / 2 - 1, sy - 9 + bob, 2, 4);
      ctx.fillRect(sx + pipe.w / 2 - 3, sy - 6 + bob, 6, 1);
      ctx.fillRect(sx + pipe.w / 2 - 2, sy - 5 + bob, 4, 1);
      ctx.fillRect(sx + pipe.w / 2 - 1, sy - 4 + bob, 2, 1);
    }

    // 2. Mario Retracting Spike Pipes!
    for (const sp of state.spikePipes) {
      const sx = Math.round(sp.x - camX);
      const sy = Math.round(sp.y - camY);
      if (sx < -40 || sx > WORLD_VIEW_W + 40) continue;

      const shake = sp.warning ? Math.round(Math.sin(t * 48)) : 0;

      // Extended Gleaming Steel Spikes (or warning tips peeking out!)
      if (sp.extended || sp.warning) {
        const spikeH = sp.extended ? 8 : 3;
        for (let i = 0; i < 3; i++) {
          const kx = sx + 3 + i * 6 + shake;
          ctx.fillStyle = sp.warning ? '#ffcf59' : '#2e2b36';
          ctx.fillRect(kx, sy - spikeH, 5, spikeH);
          ctx.fillStyle = sp.warning ? '#fff6bd' : '#e6eef5';
          ctx.fillRect(kx + 1, sy - spikeH + 1, 3, Math.max(1, spikeH - 1));
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(kx + 2, sy - spikeH, 1, Math.max(1, spikeH - 2));
        }
      }

      // Crimson-Banded Hazard Pipe body
      ctx.fillStyle = '#3b151a';
      ctx.fillRect(sx + 2 + shake, sy + 7, sp.w - 4, sp.h - 7);
      ctx.fillStyle = '#9e323c';
      ctx.fillRect(sx + 3 + shake, sy + 7, sp.w - 6, sp.h - 7);
      ctx.fillStyle = '#e06363';
      ctx.fillRect(sx + 5 + shake, sy + 7, 3, sp.h - 7);

      ctx.fillStyle = '#3b151a';
      ctx.fillRect(sx + shake, sy, sp.w, 8);
      ctx.fillStyle = sp.warning ? '#ffb703' : '#c93842';
      ctx.fillRect(sx + 1 + shake, sy + 1, sp.w - 2, 6);
      ctx.fillStyle = '#ff9c8a';
      ctx.fillRect(sx + 3 + shake, sy + 1, 4, 6);
      ctx.fillRect(sx + 7 + shake, sy + 1, sp.w - 12, 1);
      ctx.fillStyle = '#652936';
      ctx.fillRect(sx + sp.w - 7 + shake, sy + 8, 3, sp.h - 9);
      drawRivet(ctx, sx + 3 + shake, sy + 4, '#ffb185');
      drawRivet(ctx, sx + sp.w - 5 + shake, sy + 4, '#ffb185');
      if (sp.warning) drawPixelGlow(ctx, sx + sp.w / 2, sy - 1, 12, 'ember', 0.3);
    }
  }

  private drawBreakables(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    camX: number,
    camY: number,
    t: number
  ): void {
    for (const b of state.breakables) {
      if (b.broken) continue;
      const sx = Math.round(b.x - camX);
      const sy = Math.round(b.y - camY);
      if (sx < -24 || sx > WORLD_VIEW_W + 24) continue;

      drawContactShadow(ctx, sx + b.w / 2, sy + b.h, b.w + 2);
      if (b.kind === 'crystal') {
        const shimmer = Math.sin(t * 4 + b.x);
        drawPixelGlow(ctx, sx + 8, sy + 7, 12, 'aqua', 0.21 + shimmer * 0.07);
        ctx.fillStyle = '#233659';
        ctx.fillRect(sx + 5, sy, 5, 15);
        ctx.fillRect(sx + 3, sy + 2, 9, 12);
        ctx.fillRect(sx + 2, sy + 5, 11, 7);
        ctx.fillStyle = '#73ecff';
        ctx.fillRect(sx + 6, sy + 1, 3, 12);
        ctx.fillRect(sx + 4, sy + 4, 7, 8);
        drawPixelLine(ctx, sx + 9, sy + 2, sx + 11, sy + 10, '#5495cf');
        drawPixelLine(ctx, sx + 6, sy + 2, sx + 4, sy + 8, '#dbfffa');
        drawPixelLine(ctx, sx + 4, sy + 10, sx + 8, sy + 13, '#489dca');
        if (shimmer > 0.5) drawGlint(ctx, sx + 6, sy + 4, 2, '#baf8ff');
      } else if (b.kind === 'pumpkin_box') {
        ctx.fillStyle = '#471e0d';
        ctx.fillRect(sx + 1, sy + 2, 13, 13);
        ctx.fillStyle = '#eb7724';
        ctx.fillRect(sx + 2, sy + 3, 11, 11);
        ctx.fillStyle = '#ffad42';
        ctx.fillRect(sx + 4, sy + 3, 4, 10);
        ctx.fillStyle = '#4e9c35';
        ctx.fillRect(sx + 6, sy, 3, 3);
        drawPixelLine(ctx, sx + 9, sy + 4, sx + 10, sy + 12, '#b64c21');
        ctx.fillStyle = '#ffcd72';
        ctx.fillRect(sx + 4, sy + 4, 3, 1);
      } else {
        // Wooden Stardew barrel / crate
        ctx.fillStyle = '#3d1e0f';
        ctx.fillRect(sx, sy, 15, 15);
        ctx.fillStyle = '#b57135';
        ctx.fillRect(sx + 1, sy + 1, 13, 13);
        ctx.fillStyle = '#7d471d';
        ctx.fillRect(sx + 1, sy + 4, 13, 2);
        ctx.fillRect(sx + 1, sy + 10, 13, 2);
        ctx.fillStyle = '#e8b96d';
        ctx.fillRect(sx + 3, sy + 2, 3, 2);
        drawPixelLine(ctx, sx + 3, sy + 12, sx + 11, sy + 3, '#da9852', 2);
        drawPixelLine(ctx, sx + 4, sy + 12, sx + 12, sy + 3, '#8d5229');
        drawRivet(ctx, sx + 2, sy + 4, '#f0ba74');
        drawRivet(ctx, sx + 11, sy + 10, '#f0ba74');
      }
    }
  }

  private drawCheckpoints(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    camX: number,
    camY: number,
    t: number
  ): void {
    for (const cp of state.checkpoints) {
      const x = Math.round(cp.tileX * TILE_SIZE - camX);
      const y = Math.round((cp.tileY + 1) * TILE_SIZE - camY);
      if (x < -40 || x > WORLD_VIEW_W + 40) continue;

      drawContactShadow(ctx, x + 10, y + 1, 25);
      ctx.fillStyle = '#5c534d';
      ctx.fillRect(x - 1, y - 4, 22, 4);
      ctx.fillStyle = '#8f847c';
      ctx.fillRect(x + 1, y - 4, 4, 2);
      ctx.fillRect(x + 8, y - 3, 4, 2);
      ctx.fillRect(x + 15, y - 4, 4, 2);
      ctx.fillStyle = '#472515';
      ctx.fillRect(x + 2, y - 8, 16, 5);
      ctx.fillStyle = '#8f522a';
      ctx.fillRect(x + 4, y - 7, 12, 3);
      drawRivet(ctx, x + 2, y - 6, '#b8a096');
      drawRivet(ctx, x + 16, y - 6, '#b8a096');

      ctx.fillStyle = '#483234';
      ctx.fillRect(x + 19, y - 26, 2, 22);
      ctx.fillStyle = '#d39e62';
      ctx.fillRect(x + 19, y - 25, 1, 20);
      const flutter = Math.round(Math.sin(t * 6 + cp.tileX) * 2);
      ctx.fillStyle = cp.lit ? '#804139' : '#4d4657';
      ctx.fillRect(x + 21, y - 25, 8, 9);
      ctx.fillRect(x + 29, y - 24 + flutter, 4, 6);
      ctx.fillStyle = cp.lit ? '#eb8262' : '#918699';
      ctx.fillRect(x + 21, y - 24, 8, 4);
      drawPixelLine(ctx, x + 27, y - 23, x + 32, y - 23 + flutter, cp.lit ? '#ffd083' : '#bfa9b5');

      if (cp.lit) {
        const f = Math.round(Math.sin(t * 14) * 2);
        const cx = x + 10;
        const cy = y - 12;
        drawPixelGlow(ctx, cx, cy, 28 + f, 'honey', 0.34);
        ctx.fillStyle = '#eb5e28';
        ctx.fillRect(x + 4, y - 16 + f, 12, 10 - f);
        ctx.fillStyle = '#ffb703';
        ctx.fillRect(x + 6, y - 20 - f, 8, 13 + f);
        ctx.fillStyle = '#fff5b8';
        ctx.fillRect(x + 8, y - 13, 4, 5);
        const emberY = Math.round((t * 20) % 18);
        ctx.fillStyle = '#ffe585';
        ctx.fillRect(x + 6 + Math.round(Math.sin(t * 5) * 4), y - 18 - emberY, 2, 2);
      }
    }
  }

  private drawSealPedestal(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    camX: number,
    camY: number,
    t: number
  ): void {
    const tx = state.level.sealPedestalTileX;
    if (!tx) return;
    const x = Math.round(tx * TILE_SIZE - camX);
    const y = Math.round(16 * TILE_SIZE - camY);
    if (x < -60 || x > WORLD_VIEW_W + 60) return;

    drawContactShadow(ctx, x + 9, y + 1, 31);
    ctx.fillStyle = '#3c3038';
    ctx.fillRect(x - 4, y - 46, 26, 46);
    ctx.fillStyle = '#8f7d73';
    ctx.fillRect(x - 2, y - 44, 22, 44);
    ctx.fillStyle = '#b8a596';
    ctx.fillRect(x - 1, y - 43, 4, 42);
    ctx.fillStyle = '#6c5c55';
    ctx.fillRect(x - 6, y - 48, 30, 6);
    ctx.fillStyle = '#d0b69e';
    ctx.fillRect(x - 4, y - 48, 26, 1);
    ctx.fillRect(x - 2, y - 5, 21, 1);
    ctx.fillStyle = '#6a5560';
    ctx.fillRect(x + 17, y - 42, 3, 37);
    ctx.fillRect(x - 2, y - 3, 22, 3);
    drawRivet(ctx, x - 4, y - 46, '#f1c681');
    drawRivet(ctx, x + 20, y - 46, '#f1c681');

    // 6 engraved clue sockets (2 rows x 3 cols)
    ALL_CLUE_IDS.forEach((cid, idx) => {
      const lit = state.player.clues.includes(cid) || state.sealUnlocked;
      const sx = x + 1 + (idx % 3) * 6;
      const sy = y - 37 + Math.floor(idx / 3) * 9;
      if (lit) drawPixelGlow(ctx, sx + 2, sy + 3, 6, 'honey', 0.23 + Math.sin(t * 4 + idx) * 0.08);
      ctx.fillStyle = '#2d1e29';
      ctx.fillRect(sx, sy, 4, 6);
      ctx.fillStyle = lit ? '#ffe46b' : '#594854';
      ctx.fillRect(sx + 1, sy + 1, 2, 4);
      if (lit) {
        ctx.fillStyle = '#fff3bc';
        ctx.fillRect(sx + 1, sy + 1, 1, 2);
      }
    });

    if (!state.sealUnlocked) {
      const pulse = 0.35 + Math.sin(t * 5) * 0.14;
      ctx.fillStyle = `rgba(182, 125, 255, ${pulse})`;
      ctx.fillRect(x + 22, y - 165, 8, 165);
      ctx.fillStyle = `rgba(255, 230, 130, ${pulse + 0.15})`;
      ctx.fillRect(x + 25, y - 165, 2, 165);
      for (let i = 0; i < 10; i++) {
        const by = y - ((i * 17 + Math.floor(t * 24)) % 165);
        const bx = x + 23 + i % 4;
        ctx.fillRect(bx, by, 1, 2);
      }
    }
  }

  private drawWeaponPedestals(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    camX: number,
    camY: number,
    t: number
  ): void {
    for (const ped of state.weaponPedestals) {
      if (ped.pickedUp) continue;
      const sx = Math.round(ped.x - camX);
      const sy = Math.round(ped.y - camY);
      if (sx < -30 || sx > WORLD_VIEW_W + 30) continue;

      drawContactShadow(ctx, sx + 8, sy + 17, 18);
      ctx.fillStyle = '#3d3038';
      ctx.fillRect(sx + 1, sy + 10, 14, 6);
      ctx.fillStyle = '#9e8c82';
      ctx.fillRect(sx + 2, sy + 11, 12, 4);
      ctx.fillStyle = '#d2b79c';
      ctx.fillRect(sx + 3, sy + 10, 10, 1);
      drawRivet(ctx, sx + 3, sy + 13, '#ebc498');
      drawRivet(ctx, sx + 11, sy + 13, '#ebc498');
      const pulse = 0.24 + Math.sin(t * 5 + ped.id) * 0.09;
      drawPixelGlow(ctx, sx + 8, sy + 4, 14, 'honey', pulse);

      const bob = Math.round(Math.sin(ped.bobPhase) * 2);
      drawBakedSprite(ctx, this.atlas.weapons[ped.weapon], sx + 2, sy - 3 + bob, 1, false);
      if (pulse > 0.29) drawGlint(ctx, sx + 12, sy + bob, 2, '#ffe28d');
    }
  }

  private drawChestsAndTotems(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    camX: number,
    camY: number,
    t: number
  ): void {
    for (const chest of state.chests) {
      const sx = Math.round(chest.x - camX);
      const sy = Math.round(chest.y - camY);
      if (sx < -24 || sx > WORLD_VIEW_W + 24) continue;
      drawContactShadow(ctx, sx + 8, sy + 16, 19);
      if (!chest.opened) {
        const pulse = 0.22 + Math.sin(t * 4.5) * 0.08;
        drawPixelGlow(ctx, sx + 8, sy + 8, 14, 'honey', pulse);
      }
      drawBakedSprite(
        ctx,
        chest.opened ? this.atlas.chest.open : this.atlas.chest.closed,
        sx,
        sy,
        1,
        false
      );
      if (!chest.opened && Math.sin(t * 4.5 + chest.x) > 0.6) {
        drawGlint(ctx, sx + 8, sy + 8, 2, '#ffd77f');
      }
    }

    for (const totem of state.totems) {
      if (totem.collected) continue;
      const sx = Math.round(totem.x - camX);
      const sy = Math.round(totem.y - camY + Math.sin(totem.bobPhase) * 2);
      if (sx < -24 || sx > WORLD_VIEW_W + 24) continue;
      const pulse = Math.sin(t * 5 + totem.x);
      drawPixelGlow(ctx, sx + 8, sy + 8, 15, 'honey', 0.29 + pulse * 0.08);
      drawBakedSprite(ctx, this.atlas.totem, sx, sy, 1, false);
      if (pulse > 0.25) drawGlint(ctx, sx + 12, sy + 3, pulse > 0.7 ? 2 : 1, '#f7c867');
    }
  }

  private drawClues(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    camX: number,
    camY: number,
    t: number
  ): void {
    const locked = isStageClueLocked(state);
    for (const clue of state.cluesOnMap) {
      if (clue.collected) continue;
      const sx = Math.round(clue.x - camX);
      if (sx < -30 || sx > WORLD_VIEW_W + 30) continue;
      if (locked) {
        const y = Math.round(clue.y - camY + 4);
        drawContactShadow(ctx, sx + 8, y + 12, 18);
        ctx.fillStyle = '#4a2e25';
        ctx.fillRect(sx, y + 1, 16, 10);
        ctx.fillRect(sx + 2, y - 1, 12, 3);
        ctx.fillStyle = '#8d5334';
        ctx.fillRect(sx + 1, y + 2, 14, 7);
        ctx.fillStyle = '#bf8146';
        ctx.fillRect(sx + 2, y + 1, 12, 3);
        ctx.fillStyle = '#deb46f';
        ctx.fillRect(sx + 6, y + 2, 4, 5);
        ctx.fillStyle = '#764534';
        ctx.fillRect(sx + 7, y + 4, 2, 2);
        continue;
      }
      const sy = Math.round(clue.y - camY + Math.sin(clue.bobPhase) * 2.5);

      const beamAlpha = 0.16 + Math.sin(t * 4) * 0.06;
      ctx.fillStyle = `rgba(255, 236, 138, ${beamAlpha})`;
      ctx.fillRect(sx + 2, sy - 46, 10, 58);
      ctx.fillStyle = 'rgba(255, 236, 138, 0.32)';
      ctx.fillRect(sx - 2, sy - 2, 18, 16);
      drawBakedSprite(ctx, this.atlas.clues[clue.clueId], sx, sy, 1, false);
    }
  }

  private drawMushrooms(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    camX: number,
    camY: number,
    t: number
  ): void {
    for (const m of state.mushrooms) {
      if (m.collected) continue;
      const sx = Math.round(m.x - camX);
      const sy = Math.round(m.y - camY + Math.sin(m.bobPhase) * 1.5);
      if (sx < -24 || sx > WORLD_VIEW_W + 24) continue;

      if (m.kind === 'golden' || m.kind === 'glow') {
        const pulse = 0.28 + Math.sin(t * 5 + m.id) * 0.1;
        drawPixelGlow(ctx, sx + 7, sy + 7, 13, m.kind === 'golden' ? 'honey' : 'aqua', pulse);
      }
      drawContactShadow(ctx, sx + 7, Math.round(m.y - camY) + 14, 12);
      drawBakedSprite(ctx, this.atlas.mushrooms[m.kind], sx, sy, 1, false);
    }
  }

  private drawXiaoJing(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    camX: number,
    camY: number,
    t: number
  ): void {
    if (!state.xiaoJingPos) return;
    const sx = Math.round(state.xiaoJingPos.x - camX);
    const sy = Math.round(state.xiaoJingPos.y - camY);
    if (sx < -40 || sx > WORLD_VIEW_W + 40) return;

    drawContactShadow(ctx, sx + 10, sy + 21, 18);
    const waving = Math.floor(t * 4) % 2 === 0;
    const bounce = state.xiaoJingFreed ? Math.round(Math.abs(Math.sin(t * 7)) * 4) : 0;
    drawBakedSprite(
      ctx,
      waving ? this.atlas.xiaoJing.wave : this.atlas.xiaoJing.idle,
      sx,
      sy - bounce,
      -1,
      false
    );

    if (!state.xiaoJingFreed) {
      const ready = state.xiaoJingRescueReady;
      ctx.fillStyle = ready ? 'rgba(170, 254, 203, 0.23)' : 'rgba(130, 232, 255, 0.24)';
      ctx.fillRect(sx - 5, sy - 5, 31, 28);
      ctx.fillRect(sx - 1, sy - 9, 23, 36);
      ctx.fillStyle = ready ? '#c0fadd' : '#9cf5ff';
      ctx.fillRect(sx - 1, sy - 9, 23, 1);
      ctx.fillRect(sx - 1, sy + 26, 23, 1);
      ctx.fillRect(sx - 5, sy - 4, 1, 26);
      ctx.fillRect(sx + 25, sy - 4, 1, 26);
      ctx.fillRect(sx - 3, sy - 7, 3, 2);
      ctx.fillRect(sx + 21, sy - 7, 3, 2);
      ctx.fillRect(sx - 3, sy + 23, 3, 2);
      ctx.fillRect(sx + 21, sy + 23, 3, 2);
      ctx.fillStyle = '#f6fffb';
      ctx.fillRect(sx + 2, sy - 5 + Math.round(Math.sin(t * 5)), 5, 2);
    }
  }

  private drawEntityShadows(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    camX: number,
    camY: number
  ): void {
    this.drawBodyShadow(ctx, state, state.player, camX, camY);
    this.drawBodyShadow(ctx, state, state.cat, camX, camY);
    for (const enemy of state.enemies) {
      if (enemy.alive) this.drawBodyShadow(ctx, state, enemy, camX, camY);
    }
  }

  private drawBodyShadow(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    body: { x: number; y: number; w: number; h: number; onGround: boolean },
    camX: number,
    camY: number
  ): void {
    const center = body.x + body.w / 2;
    const feet = body.y + body.h;
    const sx = center - camX;
    const sy = feet - camY;
    if (sx < -36 || sx > WORLD_VIEW_W + 36 || sy < -62 || sy > WORLD_VIEW_H + 4) return;
    if (body.onGround) {
      drawContactShadow(ctx, sx, sy + 1, body.w + 4);
      return;
    }

    const tileX = Math.floor(center / TILE_SIZE);
    if (tileX < 0 || tileX >= state.level.widthTiles) return;
    let floor = feet + 52;
    for (let ty = Math.ceil((feet - 1) / TILE_SIZE); ty * TILE_SIZE < floor; ty++) {
      const tile = getTileAt(state.tiles, tileX, ty);
      if (isSolidTile(tile) || isOneWayTile(tile)) {
        floor = ty * TILE_SIZE;
        break;
      }
    }
    for (const platform of state.movingPlatforms) {
      if (center >= platform.x && center < platform.x + platform.w && platform.y >= feet && platform.y < floor) {
        floor = platform.y;
      }
    }
    const lift = Math.max(0, floor - feet);
    if (lift < 52) drawContactShadow(ctx, sx, floor - camY + 1, body.w + 4, lift);
  }

  private trackPlayerFootfall(state: GameState): void {
    const p = state.player;
    const last = this.footfall;
    const t = state.elapsedTime;
    const samePlayer = this.trackedPlayer === p;
    if (!samePlayer || t < last.time) {
      this.trackedPlayer = p;
      last.burstTime = -Infinity;
    } else if (t > last.time && state.mode === 'playing' && Math.abs(p.x - last.x) < 22 && Math.abs(p.y - last.y) < 22) {
      const landed = p.onGround && !last.grounded && last.vy > 74;
      const jumped = !p.onGround && last.grounded && p.vy < -72;
      if (landed || jumped) {
        last.burstTime = t;
        last.landed = landed;
        last.burstX = (landed ? p.x : last.x) + p.w / 2;
        last.burstY = (landed ? p.y : last.y) + p.h - 1;
        last.strength = landed ? Math.min(1, last.vy / 290) : 0.48;
      }
    }
    last.time = t;
    last.x = p.x;
    last.y = p.y;
    last.vy = p.vy;
    last.grounded = p.onGround;
  }

  private drawFootfall(
    ctx: CanvasRenderingContext2D, state: GameState, camX: number, camY: number
  ): void {
    const puff = this.footfall;
    const age = (state.elapsedTime - puff.burstTime) / (puff.landed ? 0.30 : 0.21);
    if (age < 0 || age >= 1) return;
    const dust = BIOME_ATMOSPHERE[state.level.biome].dust;
    const count = puff.landed ? 6 : 4;
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const row = Math.floor(i / 2);
      const x = Math.round(puff.burstX - camX + side * (3 + row * 2 + age * (6 + row * 4) * puff.strength));
      const y = Math.round(puff.burstY - camY - age * (4 + row * 3) - row);
      const size = 2 + row % 2 + (age < 0.28 ? 1 : 0);
      ctx.globalAlpha = (1 - age) * 0.77;
      ctx.fillStyle = dust;
      ctx.fillRect(x - 1, y, size + 1, size - 1);
      ctx.fillRect(x, y - 1, size - 1, size + 1);
      ctx.fillStyle = '#fff1d4';
      ctx.fillRect(x, y - 1, size - 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  private drawCatJett(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    camX: number,
    camY: number,
    t: number
  ): void {
    const cat = state.cat;

    for (const img of cat.afterimages) {
      ctx.globalAlpha = (img.life / img.maxLife) * 0.45;
      drawBakedSprite(
        ctx,
        this.atlas.cat.pounce,
        Math.round(img.x - camX - 4),
        Math.round(img.y - camY - 1),
        img.facing,
        true
      );
    }
    ctx.globalAlpha = 1;

    let spr = this.atlas.cat.idle[Math.floor(cat.animTime * 2.5) % 2];
    if (cat.hugTimer > 0) {
      spr = this.atlas.cat.loaf[Math.floor(cat.animTime * 4) % 2];
    } else if (cat.pounceTimer > 0) {
      spr = this.atlas.cat.pounce;
    } else if (cat.mood === 'scared') {
      spr = this.atlas.cat.scared;
    } else if (cat.idleAction === 'loaf') {
      spr = this.atlas.cat.loaf[Math.floor(cat.animTime * 1.8) % 2];
    } else if (cat.idleAction === 'stretch') {
      spr = this.atlas.cat.stretch;
    } else if (cat.idleAction === 'groom') {
      spr = this.atlas.cat.groom[Math.floor(cat.animTime * 4.5) % 2];
    } else if (!cat.onGround) {
      spr = this.atlas.cat.jump;
    } else if (Math.abs(cat.vx) > 14) {
      spr = this.atlas.cat.run[Math.floor(cat.animTime * 10) % 2];
    }

    const catDrawX = Math.round(cat.x - camX - 4);
    const trot = cat.onGround && cat.hugTimer <= 0 && Math.abs(cat.vx) > 28
      ? Math.abs(Math.round(Math.sin(cat.animTime * 19))) : 0;
    const catDrawY = Math.round(cat.y - camY - 1) - trot;
    drawBakedSprite(ctx, spr, catDrawX, catDrawY, cat.facing, false);
    drawJettCostumeOverlay(ctx, cat.costume, catDrawX, catDrawY, cat, t);

    // Compact icon bubble (only when not displaying Jett's coaching text)
    if (
      !cat.speechText &&
      (cat.mood === 'love' || cat.mood === 'scared' || cat.mood === 'mushroom' || cat.idleAction === 'loaf')
    ) {
      const bx = Math.round(cat.x + cat.w * 0.5 - camX - 6);
      const by = Math.round(cat.y - camY - 17 + Math.sin(t * 5) * 1.5);
      ctx.fillStyle = '#472515';
      ctx.fillRect(bx, by, 13, 11);
      ctx.fillStyle = '#fff9e6';
      ctx.fillRect(bx + 1, by + 1, 11, 9);
      ctx.fillStyle = '#472515';
      ctx.fillRect(bx + 5, by + 11, 3, 2);

      if (cat.mood === 'love') {
        ctx.fillStyle = '#e84855';
        ctx.fillRect(bx + 3, by + 3, 3, 3);
        ctx.fillRect(bx + 7, by + 3, 3, 3);
        ctx.fillRect(bx + 4, by + 5, 5, 2);
        ctx.fillRect(bx + 5, by + 7, 3, 1);
      } else if (cat.mood === 'scared') {
        ctx.fillStyle = '#e84848';
        ctx.fillRect(bx + 6, by + 2, 2, 4);
        ctx.fillRect(bx + 6, by + 7, 2, 2);
      } else if (cat.mood === 'mushroom') {
        ctx.fillStyle = '#e34848';
        ctx.fillRect(bx + 3, by + 2, 7, 4);
        ctx.fillStyle = '#fff9e6';
        ctx.fillRect(bx + 5, by + 3, 1, 1);
        ctx.fillStyle = '#d9be91';
        ctx.fillRect(bx + 5, by + 6, 3, 3);
      } else {
        // Pixel zZ dots for loafing
        ctx.fillStyle = '#5c7fb8';
        ctx.fillRect(bx + 3, by + 3, 3, 1);
        ctx.fillRect(bx + 4, by + 4, 1, 1);
        ctx.fillRect(bx + 3, by + 5, 3, 1);
        ctx.fillRect(bx + 7, by + 5, 3, 1);
        ctx.fillRect(bx + 8, by + 6, 1, 1);
        ctx.fillRect(bx + 7, by + 7, 3, 1);
      }
    }

    // Cat-Paw Lock-On Reticle
    if (cat.lockedEnemyId !== null) {
      const target = state.enemies.find((e) => e.id === cat.lockedEnemyId && e.alive);
      if (target) {
        const rx = Math.round(target.x + target.w * 0.5 - camX);
        const ry = Math.round(target.y - camY - 11 + Math.sin(t * 10) * 1.5);
        ctx.fillStyle = '#3b1e10';
        ctx.fillRect(rx - 6, ry - 4, 12, 9);
        ctx.fillStyle = '#8ef5ff';
        ctx.fillRect(rx - 5, ry - 3, 3, 1);
        ctx.fillRect(rx - 5, ry - 3, 1, 3);
        ctx.fillRect(rx + 2, ry - 3, 3, 1);
        ctx.fillRect(rx + 4, ry - 3, 1, 3);
        ctx.fillRect(rx - 5, ry + 3, 3, 1);
        ctx.fillRect(rx + 2, ry + 3, 3, 1);
        ctx.fillStyle = '#ffe578';
        ctx.fillRect(rx - 1, ry, 2, 2);
        ctx.fillRect(rx - 3, ry - 2, 1, 1);
        ctx.fillRect(rx, ry - 2, 1, 1);
        ctx.fillRect(rx + 2, ry - 2, 1, 1);
      }
    }
  }

  private drawDandan(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    camX: number,
    camY: number
  ): void {
    const p = state.player;
    const weapon = getActiveWeapon(p);

    ctx.save();
    for (const img of p.dashAfterimages) {
      const life = img.life / img.maxLife;
      const x = Math.round(img.x - camX + (img.facing > 0 ? -4 : -6));
      const y = Math.round(img.y - camY - 1);
      ctx.globalAlpha = life * 0.33;
      drawBakedSprite(ctx, this.atlas.dandan.dash, x, y, img.facing);
      const tail = 5 + Math.round(life * 12);
      const back = x + (img.facing > 0 ? 4 : 19);
      drawMotionStreak(ctx, back, y + 12, img.facing * tail, -2, 3, '#9ef4ef', 0.85);
    }
    ctx.restore();

    const isInvulnBlink = p.invulnTimer > 0 && Math.floor(p.invulnTimer * 18) % 2 === 0;
    let spr = this.atlas.dandan.idle[Math.floor(p.animTime * 2.2) % 2];
    if (p.hurtTimer > 0) {
      spr = this.atlas.dandan.hurt;
    } else if (p.hugTimer > 0 || p.eatTimer > 0) {
      spr = this.atlas.dandan.eat;
    } else if (p.attackTimer > 0 && (weapon === 'sword' || weapon === 'hammer')) {
      const progress = (ATTACK_DURATION - p.attackTimer) / ATTACK_DURATION;
      spr = progress < 0.55 ? this.atlas.dandan.attack[0] : this.atlas.dandan.attack[1];
    } else if (!p.onGround || p.dashTimer > 0) {
      spr = this.atlas.dandan.jump;
    } else if (Math.abs(p.vx) > 10) {
      spr = this.atlas.dandan.run[Math.floor(p.animTime * 10) % 4];
    }

    const offsetX = p.facing > 0 ? -4 : -6;
    const drawX = Math.round(p.x - camX + offsetX);
    const landingAge = state.elapsedTime - this.footfall.burstTime;
    const landing = p.onGround && this.footfall.landed && landingAge < 0.16 && p.dashTimer <= 0;
    const squash = landing ? Math.round((1 - landingAge / 0.16) * this.footfall.strength * 3) : 0;
    const stretch = !p.onGround && p.dashTimer <= 0 && Math.abs(p.vy) > 155 ? 1 : 0;
    const dash = p.dashTimer > 0 ? 2 : 0;
    const drawY = Math.round(p.y - camY - 1);

    // Human-Cat Ultimate Cyclone Aura!
    if (p.ultimateActiveTimer > 0 && p.ultimateKind === 'whirlwind') {
      ctx.save();
      ctx.strokeStyle = '#7ef2ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(drawX + 11, drawY + 10, 18 + Math.sin(state.elapsedTime * 30) * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 232, 102, 0.28)';
      ctx.beginPath();
      ctx.arc(drawX + 11, drawY + 10, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (p.attackSpeedBuffTimer > 0) {
      ctx.fillStyle = 'rgba(255, 224, 92, 0.25)';
      ctx.fillRect(drawX + 2, drawY, 18, 20);
    } else if (p.speedBuffTimer > 0) {
      ctx.fillStyle = 'rgba(116, 238, 255, 0.24)';
      ctx.fillRect(drawX + 2, drawY, 18, 20);
    }

    // Mario Pipe Pop-Out emergence scale animation!
    const pipeScale =
      p.pipeWarpTimer > 0 ? 0.35 + (1 - p.pipeWarpTimer / 0.36) * 0.65 : 1;

    const speed = Math.abs(p.vx);
    if (pipeScale >= 0.99 && (speed > 25 || dash > 0)) {
      const t = state.elapsedTime;
      const scarfX = drawX + (p.facing > 0 ? 4 : 19) - dash * p.facing;
      const scarfY = drawY + 11 + squash + dash - stretch;
      const length = dash > 0 ? 24 : Math.min(15, 6 + speed / 17);
      const wind = Math.sin(t * 18);
      ctx.save();
      ctx.globalAlpha *= isInvulnBlink ? 0.5 : 1;
      drawPixelRibbonTrail(ctx, [
        { x: scarfX - p.facing * length, y: scarfY - 1 + wind * 3 },
        { x: scarfX - p.facing * length * 0.58, y: scarfY - 3 - wind * 2 },
        { x: scarfX - p.facing * 3, y: scarfY + 1 },
        { x: scarfX, y: scarfY },
      ], '#b63446', '#ff8470', dash > 0 ? 5 : 3);
      if (p.onGround || dash > 0) {
        const leafy = state.level.biome === 'farm' || state.level.biome === 'forest';
        for (let i = 0; i < 3; i++) {
          const age = (t * 6 + i / 3) % 1;
          const dx = Math.round(5 + age * (dash > 0 ? 20 : 13));
          const px = scarfX - p.facing * dx;
          const py = drawY + 18 - Math.round(age * (3 + i));
          ctx.globalAlpha = (1 - age) * 0.6;
          ctx.fillStyle = leafy ? '#96ad58' : '#c3a68b';
          ctx.fillRect(px, py, 2, 1);
          if (leafy) ctx.fillRect(px + p.facing, py - 1, 1, 1);
        }
      }
      ctx.restore();
    }

    if (isInvulnBlink) ctx.globalAlpha = 0.5;
    if (pipeScale < 0.99) {
      ctx.save();
      ctx.translate(drawX + 11, drawY + 18);
      ctx.scale(pipeScale, pipeScale);
      drawBakedSprite(ctx, spr, -11, -18, p.facing, p.hurtTimer > 0.16);
      ctx.restore();
    } else {
      drawBakedSprite(ctx, spr, drawX - squash - dash, drawY + squash + dash - stretch,
        p.facing, p.hurtTimer > 0.16, spr.width + 2 * (squash + dash), spr.height - squash - dash + stretch);
    }
    if (isInvulnBlink) ctx.globalAlpha = 1;

    if (weapon !== 'sword' && p.hugTimer <= 0) {
      const wx = p.facing > 0 ? drawX + 15 : drawX - 3;
      drawBakedSprite(ctx, this.atlas.weapons[weapon], wx + dash * p.facing, drawY + 7 + squash, p.facing, false);
    }
  }

  private drawEnemies(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    camX: number,
    camY: number,
    t: number
  ): void {
    for (const e of state.enemies) {
      if (!e.alive) continue;
      const sx = Math.round(e.x - camX);
      const sy = Math.round(e.y - camY);
      if (sx < -64 || sx > WORLD_VIEW_W + 64 || sy < -64 || sy > WORLD_VIEW_H + 30) continue;
      this.drawSingleEnemy(ctx, e, sx, sy, e.hitFlashTimer > 0, t);
    }
  }

  private drawSingleEnemy(
    ctx: CanvasRenderingContext2D,
    e: EnemyState,
    sx: number,
    sy: number,
    flash: boolean,
    t: number
  ): void {
    if (e.isElite && !flash) {
      drawPixelGlow(ctx, sx + e.w / 2, sy + e.h / 2, Math.max(e.w, e.h) * 0.8, 'honey', 0.36);
    }

    const sqY = e.squashTimer > 0 ? 2 : e.onGround && Math.abs(e.vx) > 25
      ? -Math.abs(Math.round(Math.sin(e.animTime * 13))) : 0;

    switch (e.kind) {
      case 'slime_green':
      case 'slime_blue':
      case 'lava_slime': {
        const set = this.atlas.enemies[e.kind];
        const spr = e.state === 'telegraph' ? set.squish : !e.onGround ? set.jump : set.idle;
        drawBakedSprite(ctx, spr, sx - 1, sy + sqY, e.facing, flash);
        break;
      }
      case 'crab': {
        const frame = Math.floor(e.animTime * (e.state === 'charge' ? 14 : 7)) % 2;
        drawBakedSprite(ctx, this.atlas.enemies.crab[frame], sx - 1, sy + 1 + sqY, e.facing, flash);
        break;
      }
      case 'beetle': {
        const frame = Math.floor(e.animTime * (e.state === 'charge' ? 14 : 6)) % 2;
        drawBakedSprite(ctx, this.atlas.enemies.beetle[frame], sx - 1, sy + 1 + sqY, e.facing, flash);
        break;
      }
      case 'crow': {
        const frame = Math.floor(e.animTime * 9) % 2;
        drawBakedSprite(ctx, this.atlas.enemies.crow[frame], sx - 1, sy + 2, e.facing, flash);
        break;
      }
      case 'shroomling': {
        const frame = Math.floor(e.animTime * 5) % 2;
        drawBakedSprite(ctx, this.atlas.enemies.shroomling[frame], sx, sy + 2 + sqY, e.facing, flash);
        break;
      }
      case 'rock_golem': {
        const bodyY = sy + 6 + sqY + (e.state === 'staggered' ? 2 : 0);
        drawBakedSprite(ctx, this.atlas.enemies.rock_golem, sx + 1, bodyY, e.facing, flash);
        drawGolemCore(ctx, e, sx + 1, bodyY, t);
        break;
      }
      case 'boss_scarecrow':
      case 'boss_crab':
      case 'boss_mushroom':
      case 'boss_lava_lizard': {
        drawCustomBiomeBoss(ctx, e, sx, sy, flash, t);
        break;
      }
      case 'boss_slime': {
        if (e.phase === 1) {
          const spr = e.state === 'telegraph' ? this.atlas.enemies.boss1.squish : this.atlas.enemies.boss1.idle;
          drawBakedSprite(ctx, spr, sx, sy + 8, e.facing, flash);
        } else if (e.phase === 2) {
          drawPixelGlow(ctx, sx + e.w / 2, sy + 23, 28, 'violet', 0.42);
          const spr = e.state === 'telegraph' ? this.atlas.enemies.boss2.squish : this.atlas.enemies.boss2.idle;
          drawBakedSprite(ctx, spr, sx, sy + 8, e.facing, flash);
        } else {
          const pulse = 0.25 + Math.sin(t * 7) * 0.1;
          drawPixelGlow(ctx, sx + e.w / 2, sy + 21, 31, 'honey', pulse + 0.14);
          const hover = e.state === 'hover_cast' ? Math.round(Math.sin(t * 8) * 2) : 0;
          drawBakedSprite(ctx, this.atlas.enemies.boss3.float, sx, sy + 6 + hover, e.facing, flash);
          if (e.state === 'recover' && e.finalAttack?.kind === 'dive') {
            const flicker = Math.round(Math.abs(Math.sin(t * 8)) * 3);
            ctx.fillStyle = '#ffe39e';
            ctx.fillRect(sx - 1, sy + 23 + flicker, 5, 2);
            ctx.fillRect(sx + e.w - 4, sy + 22 - flicker, 5, 2);
            ctx.fillStyle = '#fff6cf';
            ctx.fillRect(sx + Math.round(e.w / 2), sy + 14, 3, 7);
            ctx.fillRect(sx + Math.round(e.w / 2) - 2, sy + 16, 7, 3);
          }
        }
        break;
      }
    }

    // Hammer Stun Dizzy Stars!
    if (e.stunTimer > 0) {
      for (let i = 0; i < 3; i++) {
        const a = t * 7 + (i * Math.PI * 2) / 3;
        const stx = Math.round(sx + e.w * 0.5 + Math.cos(a) * 8);
        const sty = Math.round(sy - 5 + Math.sin(a) * 2);
        ctx.fillStyle = '#ffe56b';
        ctx.fillRect(stx, sty, 2, 2);
      }
    }

    // HP Bar over normal enemies (all 6 stage bosses use the grand top Boss Bar!)
    if (!isBossKind(e.kind) && e.hp < e.maxHp) {
      const bw = 16;
      const bx = sx + Math.floor((e.w - bw) / 2);
      const by = sy - 5;
      ctx.fillStyle = '#331a12';
      ctx.fillRect(bx - 1, by - 1, bw + 2, 4);
      ctx.fillStyle = '#703429';
      ctx.fillRect(bx, by, bw, 2);
      ctx.fillStyle = '#f0544f';
      ctx.fillRect(bx, by, Math.max(1, Math.round((e.hp / e.maxHp) * bw)), 2);
    }
  }

  private drawProjectiles(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    camX: number,
    camY: number,
    t: number
  ): void {
    for (const proj of state.projectiles) {
      const px = Math.round(proj.x - camX);
      const py = Math.round(proj.y - camY);
      const r = proj.radius;
      const margin = r + 36;
      if (px < -margin || px > WORLD_VIEW_W + margin || py < -margin || py > WORLD_VIEW_H + margin) continue;

      const speed = Math.hypot(proj.vx, proj.vy);
      if (speed > 32) {
        const length = Math.min(17, speed * 0.055, (proj.maxLife - proj.life) * speed);
        drawMotionStreak(ctx, px, py, proj.vx / speed * length, proj.vy / speed * length, Math.min(4, r), proj.color, 0.7);
      }
      if (proj.kind === 'magma_ball' || proj.kind === 'star' || proj.kind === 'boss_star' ||
          proj.kind === 'cat_meteor' || proj.kind === 'spore_current' || proj.deflected) {
        const tone = proj.deflected || proj.kind === 'star' ? 'honey'
          : proj.kind === 'magma_ball' ? 'ember' : proj.kind === 'boss_star' ? 'violet' : 'aqua';
        drawPixelGlow(ctx, px, py, r + 8, tone, 0.40);
      }

      if (proj.kind === 'boomerang') {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(proj.spinAngle ?? t * 18);
        ctx.drawImage(this.atlas.weapons.boomerang.normal, -6, -6);
        ctx.restore();
      } else if (proj.kind === 'cat_meteor') {
        // Blazing Pixel Cat-Paw Star Meteor!
        ctx.fillStyle = 'rgba(126, 242, 255, 0.35)';
        ctx.beginPath();
        ctx.arc(px, py, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffe46b';
        ctx.fillRect(px - 5, py - 2, 10, 8);
        ctx.fillRect(px - 6, py - 6, 3, 3);
        ctx.fillRect(px - 1, py - 7, 3, 3);
        ctx.fillRect(px + 4, py - 6, 3, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px - 2, py, 4, 4);
      } else if (proj.kind === 'flame_trail') {
        ctx.fillStyle = 'rgba(255, 112, 42, 0.65)';
        ctx.fillRect(px - 5, py - 6, 10, 8);
        ctx.fillStyle = '#ffe566';
        ctx.fillRect(px - 3, py - 4, 6, 5);
      } else if (proj.kind === 'enemy_pumpkin') {
        ctx.fillStyle = '#471e0d';
        ctx.fillRect(px - 5, py - 5, 10, 10);
        ctx.fillStyle = '#ff7b24';
        ctx.fillRect(px - 4, py - 4, 8, 8);
        ctx.fillStyle = '#ffe875';
        ctx.fillRect(px - 2, py - 2, 2, 2);
        ctx.fillRect(px + 1, py - 2, 2, 2);
      } else if (proj.kind === 'sea_wave') {
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(proj.vx < 0 ? -1 : 1, 1);
        ctx.fillStyle = proj.deflected ? '#ac632c' : '#22668d';
        ctx.fillRect(-11, 5, 22, 5);
        ctx.fillRect(-7, 1, 17, 6);
        ctx.fillStyle = proj.deflected ? '#ffb84f' : '#35add4';
        ctx.fillRect(-8, 3, 18, 5);
        ctx.fillRect(-4, -4, 13, 8);
        ctx.fillRect(0, -7, 9, 4);
        ctx.fillStyle = proj.deflected ? '#fff1b3' : '#d3fbff';
        ctx.fillRect(-1, -7, 9, 2);
        ctx.fillRect(7, -5, 3, 4);
        ctx.fillRect(6, 2, 4, 2);
        ctx.fillRect(-10, 1, 3, 2);
        ctx.restore();
      } else if (proj.kind === 'spore_current') {
        const facing = proj.vx > 0 ? 1 : -1;
        const flicker = Math.sin(t * 16 + proj.id) * 3;
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(facing, 1);
        ctx.globalAlpha = 0.4;
        ctx.fillStyle = proj.color;
        ctx.fillRect(-r - 4, -r + 4, r + 14, 2 * r - 8);
        ctx.globalAlpha = 0.86;
        ctx.fillRect(-r + 2, -r + 1, 2 * r - 6, 2 * r - 2);
        ctx.fillRect(r - 4, -r + 5, 4, 2 * r - 10);
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#e9ffe6';
        ctx.fillRect(r - 5, -r + 4, 3, 6);
        ctx.fillRect(r - 2, -2, 2, 4);
        ctx.fillRect(-r - 7, Math.round(flicker) - 5, 4, 2);
        ctx.fillRect(-r - 2, Math.round(-flicker) + 5, 3, 2);
        ctx.restore();
      } else if (proj.kind === 'boulder') {
        drawCrystalRoller(ctx, px, py, r, proj.x / r, proj.deflected);
      } else if (proj.kind === 'stalactite') {
        ctx.fillStyle = '#2d4670';
        ctx.fillRect(px - r + 1, py - r, 2 * r - 2, r);
        ctx.fillRect(px - r + 3, py - 1, 2 * r - 6, r - 1);
        ctx.fillStyle = '#8ef5ff';
        ctx.fillRect(px - r + 3, py - r + 1, 2 * r - 6, r - 1);
        ctx.fillRect(px - 2, py, 4, r - 1);
        ctx.fillStyle = '#d5fffc';
        ctx.fillRect(px - 1, py - r + 2, 2, r + 3);
      } else if (proj.kind === 'magma_ball') {
        ctx.fillStyle = '#bd382d';
        ctx.fillRect(px - 4, py - 3, 9, 7);
        ctx.fillRect(px - 3, py - 4, 7, 9);
        drawGlint(ctx, px, py, 4, '#ff9c43');
      } else if (proj.kind === 'pumpkin') {
        ctx.fillStyle = 'rgba(255, 130, 40, 0.35)';
        ctx.fillRect(px - 7, py - 7, 14, 14);
        ctx.drawImage(this.atlas.weapons.pumpkin.normal, px - 6, py - 6);
      } else if (proj.kind === 'shockwave') {
        ctx.fillStyle = 'rgba(255, 224, 96, 0.35)';
        ctx.fillRect(px - 6, py - 9, 12, 18);
        ctx.fillStyle = proj.color;
        ctx.fillRect(px - 3, py - 7, 6, 14);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px - 1, py - 5, 2, 10);
      } else if (proj.kind === 'star' || proj.kind === 'boss_star') {
        ctx.fillStyle = proj.color;
        ctx.fillRect(px - 1, py - 1, 3, 3);
        drawGlint(ctx, px, py, Math.round(r), proj.color);
        const twinkle = (Math.floor(t * 16 + proj.id) % 4) + 1;
        ctx.fillRect(px + r - 1, py - twinkle, 1, 1);
        ctx.fillRect(px - r + 1, py + twinkle, 1, 1);
      } else if (proj.kind === 'acorn') {
        ctx.fillStyle = '#472515';
        ctx.fillRect(px - 3, py - 3, 6, 6);
        ctx.fillStyle = '#d9954c';
        ctx.fillRect(px - 2, py - 2, 4, 4);
        ctx.fillStyle = '#75411c';
        ctx.fillRect(px - 2, py - 2, 4, 2);
      } else {
        ctx.fillStyle = '#2d1636';
        ctx.fillRect(px - r, py - r, r * 2, r * 2);
        ctx.fillStyle = proj.color;
        ctx.fillRect(px - r + 1, py - r + 1, r * 2 - 2, r * 2 - 2);
        ctx.fillStyle = '#fff9e6';
        ctx.fillRect(px - 1, py - 1, 2, 2);
      }
      if (proj.deflected) drawGlint(ctx, px, py, Math.min(4, Math.round(r)), '#ffdc88');
    }
  }

  private drawSlashes(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    camX: number,
    camY: number
  ): void {
    if (state.slashes.length === 0) return;
    // Allow for the heavy arc, its sparks, and the offset from the origin.
    const margin = 50;
    ctx.save();
    for (const sl of state.slashes) {
      const sx = Math.round(sl.x - camX);
      const sy = Math.round(sl.y - camY);
      if (sx < -margin || sx > WORLD_VIEW_W + margin || sy < -margin || sy > WORLD_VIEW_H + margin) continue;
      const ratio = Math.max(0, Math.min(1, sl.life / sl.maxLife));
      const progress = 0.24 + (1 - ratio) * 0.7;
      const dir = sl.facing;
      ctx.globalAlpha = Math.min(1, ratio * 1.5);

      if (sl.isCatClaw) {
        drawPixelSlashArc(ctx, sx - dir * 9, sy, dir, progress, 16, '#fff3d3', '#73dbef');
        for (let i = -1; i <= 1; i++) {
          const y = sy + i * 4;
          drawPixelLine(ctx, sx - dir * 7, y - 7, sx + dir * 8, y + 5, '#4faaca', 2);
          drawPixelLine(ctx, sx - dir * 5, y - 6, sx + dir * 5, y + 2, i === 0 ? '#ebffff' : '#ffe478');
        }
        if (ratio > 0.45) drawGlint(ctx, sx + dir * 9, sy + 3, 2, '#b8f7ff');
      } else if (sl.isDownSlash) {
        const reach = sl.isHammer ? 19 : 15;
        ctx.save();
        ctx.translate(sx, sy - 8);
        ctx.rotate(Math.PI / 2);
        drawPixelSlashArc(ctx, 0, 0, 1, progress, reach, '#f3ffff', '#61d9ee', !!sl.isHammer);
        ctx.restore();
        for (const side of [-1, 1]) {
          drawPixelLine(ctx, sx + side * 12, sy - 2, sx + side * 4, sy + 6, '#68d5ed', 2);
        }
        drawPixelLine(ctx, sx - 4, sy + 6, sx + 4, sy + 6, '#e8ffff', 2);
        if (ratio > 0.5) drawGlint(ctx, sx, sy + 7, 3, '#a1ecff');
      } else {
        const heavy = !!(sl.isHammer || sl.isFinisher);
        const pivot = sx - dir * 7;
        const radius = sl.isHammer ? 28 : heavy ? 25 : 20;
        const edge = sl.isHammer ? '#ff935d' : heavy ? '#ffc96d' : '#79ddeb';
        drawPixelSlashArc(ctx, pivot, sy + 2, dir, progress, radius, '#fff6d4', edge, heavy);
        if (heavy) drawPixelSlashArc(ctx, pivot, sy + 2, dir, Math.max(0.07, progress - 0.16),
          radius - 5, '#ffe595', sl.isHammer ? '#b65755' : '#ce794e');
      }
    }
    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D, state: GameState, camX: number, camY: number): void {
    if (state.particles.length === 0) return;
    ctx.save();
    for (const pt of state.particles) {
      const x = Math.round(pt.x - camX);
      const y = Math.round(pt.y - camY);
      if (x < -12 || x > WORLD_VIEW_W + 12 || y < -12 || y > WORLD_VIEW_H + 12) continue;
      const life = Math.max(0, Math.min(1, pt.life / pt.maxLife));
      ctx.globalAlpha = life;
      if (pt.glow) {
        const seconds = Math.min(0.065, pt.maxLife - pt.life);
        drawMotionStreak(ctx, x, y, pt.vx * seconds, pt.vy * seconds, Math.min(3, pt.size), pt.color, 0.54);
      }
      ctx.fillStyle = pt.color;
      ctx.fillRect(x, y, pt.size, pt.size);
      if (pt.glow && life > 0.36) {
        const cx = x + Math.floor(pt.size / 2);
        const cy = y + Math.floor(pt.size / 2);
        const arm = Math.min(4, Math.floor(pt.size / 2) + (life > 0.72 ? 2 : 1));
        ctx.globalAlpha = life * 0.82;
        drawGlint(ctx, cx, cy, arm, pt.color);
      }
    }
    ctx.restore();
  }

  // ========================================================
  // NATIVE 1280x720 RAZOR-SHARP HD UI RENDERING
  // ========================================================

  private toScreen(wx: number, wy: number, camX: number, camY: number): { x: number; y: number } {
    return { x: (wx - camX) * WORLD_ZOOM, y: (wy - camY) * WORLD_ZOOM };
  }

  private drawWorldPromptsHD(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    camX: number,
    camY: number,
    t: number,
    touchMode: boolean
  ): void {
    const p = state.player;

    if (state.mode === 'playing' && state.dialogueQueue.length === 0) {
      const mailbox = state.level.props.find((prop) => prop.kind === 'mailbox');
      if (mailbox && Math.abs(mailbox.x - p.x) < 112) {
        const point = this.toScreen(mailbox.x + 8, mailbox.y - 26, camX, camY);
        const near = Boolean(findNearbyMailbox(state));
        drawEnvelope(ctx, point.x - 13, Math.round(point.y - 29 + Math.sin(t * 4) * 4), 2);
        if (near) {
          const x = Math.max(102, Math.min(HD_WIDTH - 102, point.x));
          drawStardewPanel(ctx, x - 93, point.y - 68, 186, 33, '#fff4d8');
          drawPixelText(ctx, touchMode ? '按「抱/交」读信' : '按 F 读信', x, point.y - 60, UI_COLORS.inkDark, 16, 'center', '');
        }
      }
    }

    this.drawBossPromptHD(ctx, state, camX, camY, touchMode);

    // 0. Walkable Homestead Station Prompts & Xiao Jing Live Chatter Bubble!
    if (state.isHomestead && state.homesteadModal === null && state.dialogueQueue.length === 0) {
      const nearby = findNearbyHomesteadStation(state);
      for (const st of state.homesteadStations) {
        const pos = this.toScreen(st.tileX * TILE_SIZE + 16, st.tileY * TILE_SIZE - 26, camX, camY);
        if (pos.x < -120 || pos.x > HD_WIDTH + 120) continue;
        const active = nearby?.kind === st.kind;
        drawPixelText(
          ctx,
          active ? `▶ 按 [F] 打开 ${st.label}` : st.label,
          pos.x,
          pos.y - (active ? 22 + Math.sin(t * 6) * 3 : 10),
          active ? '#ffe86b' : '#f7edd2',
          active ? 16 : 13,
          'center'
        );
      }

      if (state.saveData.xiaoJingRescued && state.xiaoJingPos && state.xiaoJingChatterText) {
        const xp = this.toScreen(state.xiaoJingPos.x + 12, state.xiaoJingPos.y - 22, camX, camY);
        if (xp.x > -180 && xp.x < HD_WIDTH + 180) {
          const txt = state.xiaoJingChatterText;
          const bw = Math.min(440, Math.max(220, txt.length * 13 + 28));
          const bx = Math.max(16, Math.min(HD_WIDTH - bw - 16, Math.round(xp.x - bw / 2)));
          const by = Math.max(146, Math.round(xp.y - 54));
          drawStardewPanel(ctx, bx, by, bw, 40, '#fff9e6');
          drawPixelText(ctx, txt, bx + bw / 2, by + 12, '#6e2812', 13, 'center', '');
        }
      }
    }

    // 1. Jett's Subtle Diegetic Coaching Speech Balloon (Level 1!)
    if (state.cat.speechText && state.mode === 'playing' && !state.bossTriggered &&
      state.dialogueQueue.length === 0 && !findNearbyMailbox(state)) {
      const pos = this.toScreen(state.cat.x + state.cat.w * 0.5, state.cat.y - 10, camX, camY);
      const rows = wrapChineseText(`Jett: ${state.cat.speechText}`, 26);
      const boxW = Math.max(190, Math.max(...rows.map((row) => row.length)) * 14 + 28);
      const boxH = 24 + 19 * rows.length;
      const bx = Math.max(18, Math.min(HD_WIDTH - boxW - 18, Math.round(pos.x - boxW / 2)));
      const by = Math.max(132, Math.round(pos.y - boxH - 12));
      drawStardewPanel(ctx, bx, by, boxW, boxH, '#fff7de');
      rows.forEach((row, i) =>
        drawPixelText(ctx, row, bx + boxW / 2, by + 11 + i * 19, UI_COLORS.inkDark, 14, 'center', '')
      );
    }

    // 2. Mario Warp Pipe hint when near
    for (const pipe of state.pipes) {
      if (Math.abs(p.x - pipe.x) < 42 && Math.abs(p.y - pipe.y) < 48) {
        const pos = this.toScreen(pipe.x + pipe.w * 0.5, pipe.y - 14, camX, camY);
        drawPixelText(
          ctx,
          `按 ${touchMode ? '「管道」' : '[S]'} 钻入 → ${pipe.label ?? '秘室'}`,
          pos.x,
          pos.y - 18,
          '#b8ffa6',
          15,
          'center'
        );
      }
    }

    // 3. Weapon Pedestal Hover Card!
    for (const ped of state.weaponPedestals) {
      if (ped.pickedUp) continue;
      if (Math.hypot(p.x - ped.x, p.y - ped.y) < 52) {
        const pos = this.toScreen(ped.x + 8, ped.y - 14, camX, camY);
        const info = WEAPON_CATALOG[ped.weapon];
        const cardW = 248;
        const cx = Math.max(16, Math.min(HD_WIDTH - cardW - 16, Math.round(pos.x - cardW / 2)));
        const cy = Math.max(126, Math.round(pos.y - 76));
        drawStardewPanel(ctx, cx, cy, cardW, 66, '#fff4cf');
        drawPixelText(ctx, `✦ ${info.name} [${info.tag}]`, cx + cardW / 2, cy + 9, '#8c3114', 14, 'center', '');
        drawPixelText(ctx, info.desc, cx + cardW / 2, cy + 28, UI_COLORS.inkDark, 11, 'center', '');
        const interact = touchMode ? '点「抱/交」' : '按 F';
        const actionText = p.weapons.includes(ped.weapon)
          ? `${interact}切到这把武器` : p.weapons[1] === null
            ? '走近自动装入副手' : `${interact}替换当前第 ${p.activeSlot + 1} 槽`;
        drawPixelText(ctx, actionText, cx + cardW / 2, cy + 45, '#2d7a22', 12, 'center', '');
      }
    }

    // 4. Clue Name Badges & Xiao Jing Label
    const clueLocked = isStageClueLocked(state);
    for (const clue of state.cluesOnMap) {
      if (clue.collected) continue;
      const pos = this.toScreen(clue.x + 8, clue.y - 12, camX, camY);
      if (pos.x < -80 || pos.x > HD_WIDTH + 80) continue;
      drawPixelText(
        ctx, clueLocked ? '击败守护者后开启' : `★ ${clue.name}`, pos.x, pos.y - 16,
        clueLocked ? '#ffddc3' : '#fff29c', 15, 'center'
      );
    }

    for (const cp of state.checkpoints) {
      const dist = Math.abs(p.x - cp.tileX * TILE_SIZE);
      if (dist < 62 && !state.bossTriggered) {
        const pos = this.toScreen(cp.tileX * TILE_SIZE + 10, cp.tileY * TILE_SIZE - 16, camX, camY);
        drawPixelText(
          ctx,
          cp.lit ? '✦ 复活篝火 · 静立烤火回血' : '篝火复活点',
          pos.x,
          pos.y - 16,
          cp.lit ? '#ffe799' : '#ebe0cc',
          14,
          'center'
        );
      }
    }

    if (state.level.sealPedestalTileX && !state.sealUnlocked) {
      const sx = state.level.sealPedestalTileX * TILE_SIZE;
      if (Math.abs(p.x - sx) < 84) {
        const pos = this.toScreen(sx + 10, 12 * TILE_SIZE, camX, camY);
        const ready = p.clues.length >= ALL_CLUE_IDS.length;
        drawPixelText(
          ctx,
          ready
            ? touchMode ? '点「抱/交」解除王座封印' : '按 F 提交线索 · 解除王座封印'
            : `六星封印石碑：需集齐小井线索 (${p.clues.length}/${ALL_CLUE_IDS.length})`,
          pos.x,
          pos.y + Math.sin(t * 4) * 4,
          ready ? '#ffe86b' : '#f2c2ff',
          17,
          'center'
        );
      }
    }

    this.drawXiaoJingPromptHD(ctx, state, camX, camY, touchMode);
  }

  private drawXiaoJingPromptHD(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    camX: number,
    camY: number,
    touchMode: boolean,
  ): void {
    if (!state.xiaoJingPos || state.dialogueQueue.length > 0) return;
    const pos = this.toScreen(state.xiaoJingPos.x + 10, state.xiaoJingPos.y - 12, camX, camY);
    const rescuePending = state.mode === 'playing' && state.xiaoJingRescueReady &&
      !state.xiaoJingFreed && state.dialogueQueue.length === 0;
    if (rescuePending) {
      const w = 208;
      const offscreen = pos.x < 12 || pos.x > HD_WIDTH - 12;
      const peopleCanRescue = canRescueXiaoJing(state);
      const text = offscreen
        ? pos.x < 12 ? '← 左边的小井在等你' : '去右边救小井 →'
        : peopleCanRescue
          ? touchMode ? '点「抱/交」救小井' : '按 F 救小井'
          : '走到小井身边';
      const x = Math.max(18, Math.min(HD_WIDTH - w - 18, Math.round(pos.x - w / 2)));
      const y = offscreen
        ? Math.max(225, Math.min(440, Math.round(pos.y - 72)))
        : Math.max(145, Math.round(pos.y - 56));
      drawStardewPanel(ctx, x, y, w, 40, '#e9f6df');
      drawPixelText(ctx, text, x + w / 2, y + 11, '#245647', 16, 'center', '');
    } else if (pos.x > -40 && pos.x < HD_WIDTH + 40) {
      drawPixelText(
        ctx, state.xiaoJingFreed ? '♥ 小井 ♥' : '小井在泡泡里', pos.x, pos.y - 16,
        state.xiaoJingFreed ? '#ff9ec4' : '#a8f7ff', 15, 'center',
      );
    }
  }

  private drawBossPromptHD(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    camX: number,
    camY: number,
    touchMode: boolean,
  ): void {
    if (!state.bossTriggered || state.bossIntroTimer > 0) return;
    const boss = state.enemies.find((enemy) =>
      enemy.alive && enemy.kind === state.level.stageBossKind
    );
    if (!boss) return;

    let text = '';
    let background = '#ffddb8';
    let ink = '#842e2b';
    if (boss.kind === 'boss_scarecrow') {
      if (boss.state === 'telegraph') {
        text = boss.scarecrowAttack?.kind === 'toss' ? '南瓜雨 · 离开落点' : '镰刀冲锋 · 跳';
      } else if (boss.state === 'recover') {
        text = '破绽 · 反击';
        background = '#fff1b6';
        ink = '#754413';
      }
    } else if (boss.kind === 'boss_crab') {
      background = '#def8ed';
      ink = '#174e60';
      if (boss.state === 'telegraph') {
        text = boss.captainAttack?.kind === 'slam' ? '砸浪 · 离开落点' : '巨钳冲锋 · 跳';
      } else if (boss.state === 'staggered') {
        text = '钳盾散开 · 追击';
      } else if (boss.state === 'wave_windup' || (boss.state === 'recover' &&
        state.projectiles.some((wave) => wave.kind === 'sea_wave' && wave.fromEnemy))) {
        text = touchMode ? '浪靠近时点连击' : '浪靠近时挥剑';
      }
    } else if (boss.kind === 'boss_mushroom' && boss.queenSweep) {
      const floor = boss.queenSweep.lane === 'floor';
      background = floor ? '#e0f9dc' : '#f4e5ff';
      ink = floor ? '#28583e' : '#59337d';
      if (boss.state === 'telegraph') {
        text = floor ? '地面孢子 · 跳上菌伞' : '高处孢子 · 回地面';
      } else if (boss.state === 'recover') {
        text = '女王现身 · 追击';
        background = '#fff0c9';
        ink = '#79502c';
      }
    } else if (boss.kind === 'rock_golem') {
      const attack = boss.golemAttack;
      background = '#efe1e0';
      ink = '#57374f';
      if (boss.state === 'telegraph' && attack?.kind === 'boulder') {
        text = '滚石 · 跳过去';
      } else if ((boss.state === 'telegraph' || boss.state === 'jump') && attack?.kind === 'slam') {
        text = attack.onSeam ? '晶缝要碎 · 快离开' : '重落 · 离开标记';
      } else if (boss.state === 'staggered') {
        text = '晶核暴露 · 反击';
        background = '#dff8eb';
        ink = '#235d52';
      } else if (boss.state === 'recover') {
        text = '短暂破绽 · 反击';
        background = '#fdf0d1';
        ink = '#7d5128';
      }
    } else if (boss.kind === 'boss_lava_lizard') {
      background = '#f9dfc1';
      ink = '#823e3b';
      if (boss.state === 'telegraph' && boss.lavaAttack) {
        text = boss.lavaAttack.kind === 'rush' ? '冲撞 · 跳过火线' : '火雨 · 离开落点';
      } else if (boss.state === 'staggered') {
        text = '背甲裂开 · 追击';
        background = '#e1f6da';
        ink = '#39624a';
      } else if (boss.state === 'recover') {
        text = touchMode ? '背甲打开 · 点下劈' : '背甲打开 · 空中 S+J';
        background = '#fff0b9';
        ink = '#7a4922';
      }
    } else if (boss.kind === 'boss_slime' && boss.finalAttack) {
      const attack = boss.finalAttack;
      background = boss.phase === 1 ? '#e8f0cc' : boss.phase === 2 ? '#eee0fa' : '#ffedbf';
      ink = boss.phase === 1 ? '#46633d' : boss.phase === 2 ? '#5c4273' : '#784923';
      if (boss.state === 'telegraph') {
        if (attack.kind === 'charge') text = '冲撞 · 跳起来';
        else if (attack.kind === 'stars') text = '星芒 · 从空隙躲开';
        else text = attack.kind === 'dive' ? '俯冲 · 离开落点' : '重砸 · 离开落点';
      } else if (boss.state === 'jump' && attack.kind === 'dive') {
        text = '俯冲 · 离开落点';
      } else if (boss.state === 'recover' && attack.kind === 'dive') {
        text = '落地了 · 现在反击';
      }
    }
    if (!text) return;

    const pos = this.toScreen(boss.x + boss.w / 2, boss.y - 15, camX, camY);
    if (pos.x < 0 || pos.x > HD_WIDTH) return;
    const aboveHudEdge = pos.y - 35 < 150;
    const targetX = aboveHudEdge ? pos.x + (pos.x < HD_WIDTH / 2 ? 146 : -146) : pos.x;
    const x = Math.max(102, Math.min(HD_WIDTH - 102, targetX));
    const top = Math.max(150, pos.y - 35);
    drawStardewPanel(ctx, x - 94, top, 188, 32, background);
    drawPixelText(ctx, text, x, top + 8, ink, 16, 'center', '');
  }

  private drawFloatingTextsHD(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    camX: number,
    camY: number
  ): void {
    if (state.floatingTexts.length === 0) return;
    ctx.save();
    ctx.lineJoin = 'round';
    for (const ft of state.floatingTexts) {
      const pos = this.toScreen(ft.x, ft.y, camX, camY);
      if (pos.x < -90 || pos.x > HD_WIDTH + 90 || pos.y < -32 || pos.y > HD_HEIGHT + 32) continue;
      const life = Math.max(0, Math.min(1, ft.life / ft.maxLife));
      const impact = /^[+-]\d/.test(ft.text) || /^(暴击|晶甲|熔甲|晶核)/.test(ft.text);
      const pop = impact ? Math.max(0, Math.round((life - 0.76) * 19)) : 0;
      ctx.globalAlpha = Math.min(1, life * 2.5);
      drawPixelText(ctx, ft.text, pos.x, pos.y - pop, ft.color, (ft.size ?? 15) + pop,
        'center', impact ? '' : '#2d140c', undefined, impact ? '#351c27' : undefined);
    }
    ctx.restore();
  }

  private drawTotemReviveOverlayHD(ctx: CanvasRenderingContext2D, state: GameState): void {
    const progress = 1 - state.totemOverlayTimer / 1.45;
    const alpha = progress < 0.7 ? 1 : (1 - progress) / 0.3;
    const scale = 8 + Math.sin(progress * Math.PI) * 7;
    const wobble = Math.sin(progress * Math.PI * 5) * 0.22;

    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha * 0.28);
    ctx.fillStyle = '#ffe975';
    ctx.fillRect(0, 0, HD_WIDTH, HD_HEIGHT);
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.translate(HD_WIDTH * 0.5, HD_HEIGHT * 0.45);
    ctx.rotate(wobble);
    ctx.imageSmoothingEnabled = false;
    const sz = Math.round(16 * scale);
    ctx.drawImage(this.atlas.totem.normal, -sz / 2, -sz / 2, sz, sz);
    ctx.restore();
  }

  private drawHudHD(ctx: CanvasRenderingContext2D, state: GameState, t: number, touchMode: boolean): void {
    const { player, cat } = state;
    const font = touchMode ? 18 : 15;
    drawStardewPanel(ctx, 16, 14, 524, 142);
    drawRivet(ctx, 21, 19, '#ffe3aa');
    drawRivet(ctx, 533, 19, '#ffe3aa');
    drawRivet(ctx, 21, 149, '#ffe3aa');
    drawRivet(ctx, 533, 149, '#ffe3aa');

    const heartCount = Math.ceil(player.maxHp / 2);
    const step = Math.min(27, Math.floor(165 / Math.max(1, heartCount)));
    const low = player.hp <= 3 && Math.sin(t * 8) > 0;
    drawItemWell(ctx, 27, 23, 239, 31, low ? '#edb592' : '#ebc995');
    for (let i = 0; i < heartCount; i++) {
      const hp = player.hp - i * 2;
      const spr = hp >= 2 ? this.atlas.ui.heartFull : hp === 1 ? this.atlas.ui.heartHalf : this.atlas.ui.heartEmpty;
      const width = step - 3;
      const height = Math.min(23, width);
      ctx.drawImage(spr.normal, 32 + i * step, 38 - Math.floor(height / 2), width, height);
    }
    drawPixelText(ctx, `${player.hp}/${player.maxHp}`, 258, 28, '#621f27', font, 'right', '');

    drawItemWell(ctx, 272, 23, 37, 31, player.hasTotem ? '#fff2b4' : '#ddbd89', player.hasTotem);
    if (player.hasTotem) {
      ctx.drawImage(this.atlas.totem.normal, 278, 25, 25, 25);
    } else {
      drawPixelText(ctx, '图腾', 291, 30, '#705036', touchMode ? 14 : 12, 'center', '');
    }

    drawItemWell(ctx, 315, 23, 111, 31, '#f5e6bf');
    const clueText = `线索 ${player.clues.length}/${ALL_CLUE_IDS.length}${touchMode ? '' : ' [Tab]'}`;
    drawPixelText(ctx, clueText, 370, 28, player.clues.length >= ALL_CLUE_IDS.length ? '#28683d' : UI_COLORS.inkDark,
      font, 'center', '', 101);
    drawItemWell(ctx, 432, 23, 96, 31, '#fcdfa0');
    ctx.drawImage(this.atlas.ui.coin.normal, 437, 29, 18, 18);
    drawPixelText(ctx, String(player.coins), 520, 28, '#744015', font + 1, 'right', '', 61);

    const bondReady = player.bondEnergy >= 100;
    const bondLabel = bondReady ? (touchMode ? '点「奥义」释放' : '[R] 释放人猫合体奥义')
      : `羁绊 ${Math.floor(player.bondEnergy)}%`;
    const dashCooldown = hasBlessing(state, 'swift_breeze') ? DASH_COOLDOWN * 0.7 : DASH_COOLDOWN;
    const dashAvailable = player.onGround || player.canAirDash;
    const dashCharge = dashAvailable ? 1 - player.dashCooldown / dashCooldown : 0;
    drawPixelText(ctx, bondLabel, 28, 57, bondReady ? '#90421a' : '#205472', font, 'left', '');
    drawPixelText(ctx, dashAvailable ? (touchMode ? '冲刺' : '冲刺 [Shift]') : '冲刺 · 落地恢复',
      292, 57, '#3c5d37', font, 'left', '');
    drawPixelMeter(ctx, 27, 78, 254, 13, player.bondEnergy / 100,
      bondReady ? '#d99a2c' : '#36a9c5', bondReady ? '#fff1a5' : '#a6fbfc', 4);
    drawPixelMeter(ctx, 291, 78, 237, 13, dashCharge, '#5b9946', '#bce78c', 4);
    if (bondReady && Math.sin(t * 5) > 0) drawGlint(ctx, 271, 66, 4, '#c3863d');

    for (let slot = 0; slot < player.weapons.length; slot++) {
      const wx = 27 + slot * 124;
      const wy = 98;
      const wk = player.weapons[slot];
      const active = player.activeSlot === slot;
      drawItemWell(ctx, wx, wy, 118, 45, active ? '#fff0b4' : '#e4c991', active);
      if (!wk) {
        drawPixelText(ctx, `[${slot + 1}] 空槽`, wx + 59, wy + 13, '#705036', font, 'center', '');
        continue;
      }

      const level = player.weaponLevels[wk] ?? 1;
      ctx.drawImage(this.atlas.weapons[wk].normal, wx + 5, wy + 7, 28, 28);
      drawPixelText(ctx, `[${slot + 1}]${getWeaponDisplayName(wk, level).slice(0, 5)}`,
        wx + 35, wy + 4, active ? '#802c16' : UI_COLORS.inkDark, touchMode ? 17 : 13, 'left', '', 78);
      drawPixelText(ctx, '★'.repeat(level), wx + 35, wy + 24, '#835019', font - 1, 'left', '');
    }

    drawPixelText(ctx, touchMode ? '红菇' : '红菇 [E]', 276, 111, UI_COLORS.inkWarm, font, 'left', '');
    for (let i = 0; i < MAX_MUSHROOM_POUCH; i++) {
      const x = 336 + i * 34;
      const y = 103;
      const kind = player.pouch[i];
      drawItemWell(ctx, x, y, 31, 34, kind ? '#f4dbac' : '#d4af78');
      if (kind) ctx.drawImage(this.atlas.mushrooms[kind].normal, x + 3, y + 4, 25, 25);
    }

    const jettStatus = cat.idleAction === 'loaf' ? '揣手手' : cat.lockedEnemyId !== null ? '锁敌中' : `Lv.${cat.affinityLevel}`;
    drawPixelText(ctx, 'Jett', 525, 101, '#345735', font - 1, 'right', '');
    drawPixelText(ctx, jettStatus, 525, 120, '#345735', font - 1, 'right', '');

    // Active Mushroom Buff Countdown Pills + Active Roguelike Blessings Strip!
    let buffY = 163;
    if (player.speedBuffTimer > 0) {
      drawStardewPanel(ctx, 16, buffY, 224, 32, '#dff9ff');
      const ratio = Math.min(1, player.speedBuffTimer / BUFF_DURATION);
      ctx.fillStyle = '#4fc8f0';
      ctx.fillRect(24, buffY + 23, Math.round(208 * ratio), 4);
      drawPixelText(ctx, `✦ 疾风移速 ${player.speedBuffTimer.toFixed(1)}s`, 26, buffY + 5, '#195a80', font, 'left', '');
      buffY += 36;
    }
    if (player.attackSpeedBuffTimer > 0) {
      drawStardewPanel(ctx, 16, buffY, 224, 32, '#fff4cc');
      const ratio = Math.min(1, player.attackSpeedBuffTimer / BUFF_DURATION);
      ctx.fillStyle = '#e89d23';
      ctx.fillRect(24, buffY + 23, Math.round(208 * ratio), 4);
      drawPixelText(ctx, `✦ 狂攻射速 ${player.attackSpeedBuffTimer.toFixed(1)}s`, 26, buffY + 5, '#8a4612', font, 'left', '');
      buffY += 36;
    }
    if (player.blessings.length > 0) {
      const names = player.blessings.map((b) => BLESSING_MAP[b]?.name ?? b).join(' · ');
      const pw = Math.min(524, Math.max(200, names.length * 13 + 48));
      drawStardewPanel(ctx, 16, buffY, pw, 28, '#f5e8ff');
      drawPixelText(ctx, `✦ 祝福：${names}`, 26, buffY + 4, '#5c2680', font, 'left', '', pw - 20);
    }

    // Boss Rush Wave & Speedrun Timer Pill (centered neatly in HUD-Minimap gap at x=751!)
    if (state.isBossRush) {
      drawStardewPanel(ctx, 661, 82, 180, 32, '#fff0c4');
      drawPixelText(
        ctx,
        `连战 ${state.bossRushWave + 1}/6 · ${state.bossRushTimer.toFixed(1)}s`,
        751,
        90,
        '#8a2b10',
        font,
        'center',
        '',
        162
      );
    }

    // All 6 Biome Bosses Health Bar (Top Center!)
    const activeBoss = state.bossTriggered
      ? state.enemies.find((enemy) => enemy.alive && isBossKind(enemy.kind))
      : undefined;
    if (activeBoss) {
      if (activeBoss.kind === 'boss_slime') {
        this.drawBossBarHD(
          ctx,
          activeBoss.phase === 1
            ? '史莱姆王 · 一形态 (1/3)'
            : activeBoss.phase === 2
              ? '紫晶荆棘王 · 二形态 (2/3)'
              : '浮空星冠领主 · 终极形态 (3/3)',
          activeBoss.hp,
          activeBoss.maxHp,
          activeBoss.phase === 1 ? '#62bf45' : activeBoss.phase === 2 ? '#b35cf2' : '#ff5e84',
          activeBoss.phase === 1 ? '#a8eb7c' : activeBoss.phase === 2 ? '#e6b3ff' : '#ffd86b',
          touchMode
        );
      } else if (activeBoss.kind === 'boss_scarecrow') {
        this.drawBossBarHD(ctx, '暴走南瓜稻草人', activeBoss.hp, activeBoss.maxHp, '#eb7b24', '#ffd873', touchMode);
      } else if (activeBoss.kind === 'boss_crab') {
        this.drawBossBarHD(ctx, '海盗巨钳蟹船长', activeBoss.hp, activeBoss.maxHp, '#e04238', '#ff9e8a', touchMode);
      } else if (activeBoss.kind === 'boss_mushroom') {
        this.drawBossBarHD(ctx, '幻光菌伞女王', activeBoss.hp, activeBoss.maxHp, '#8b5cf6', '#9ef7ff', touchMode);
      } else if (activeBoss.kind === 'boss_lava_lizard') {
        this.drawBossBarHD(ctx, '熔岩炎魔蜥 (下劈踩背暴击!)', activeBoss.hp, activeBoss.maxHp, '#e8481c', '#ffe066', touchMode);
      } else {
        this.drawBossBarHD(ctx, '矿洞领主 · 晶石岩石傀儡·觉醒', activeBoss.hp, activeBoss.maxHp, '#4ab8e0', '#a8f5ff', touchMode);
      }
    }

    // Stage Intro Banner
    if (
      state.stageBannerTimer > 0 &&
      state.bossIntroTimer <= 0 &&
      state.mode === 'playing' &&
      state.dialogueQueue.length === 0
    ) {
      ctx.globalAlpha = Math.min(1, state.stageBannerTimer * 1.4);
      drawStardewPanel(ctx, 440, 152, 400, 74);
      drawPixelText(ctx, state.level.name, 640, 166, UI_COLORS.inkDark, 22, 'center', '');
      drawPixelText(ctx, state.level.subtitle, 640, 198, UI_COLORS.inkWarm, 15, 'center', '');
      ctx.globalAlpha = 1;
    }
  }

  private drawHomesteadBannerCardHD(ctx: CanvasRenderingContext2D, state: GameState): void {
    drawStardewPanel(ctx, HD_WIDTH - 348, 14, 332, 108, '#f8e9c6');
    drawPixelText(ctx, '🏡 蛋蛋的星露农舍家园', HD_WIDTH - 182, 26, '#7a2f15', 18, 'center', '');
    drawPixelText(ctx, '左右散步靠近设施按 [F] 打开面板', HD_WIDTH - 182, 54, UI_COLORS.inkDark, 13, 'center', '');
    drawPixelText(
      ctx,
      state.saveData.xiaoJingRescued ? '✓ 小井已搬入摆摊 · 随时按 [F] 吐槽他！' : '提示：救回小井后他会搬来院子摆摊！',
      HD_WIDTH - 182,
      78,
      state.saveData.xiaoJingRescued ? '#2d7a22' : '#8c5522',
      12,
      'center',
      ''
    );
  }

  private drawBossBarHD(
    ctx: CanvasRenderingContext2D,
    title: string,
    hp: number,
    maxHp: number,
    barColor: string,
    barLight: string,
    touchMode: boolean
  ): void {
    const centerX = 751;
    const barW = 344;
    const x = centerX - barW / 2;
    drawStardewPanel(ctx, x - 16, 14, barW + 32, 60, '#f3ddba');
    drawPixelText(ctx, title, centerX, 20, UI_COLORS.inkDark, touchMode ? 20 : 17, 'center', '', barW);
    drawPixelMeter(ctx, x, 47, barW, 17, hp / maxHp, barColor, barLight, 8);
  }

  private drawComboCounterHD(ctx: CanvasRenderingContext2D, state: GameState, t: number): void {
    const count = state.player.comboCount;
    if (count < 2) return;
    const hot = count >= 6;
    const y = 140 + (hot ? Math.round(Math.sin(t * 14) * 2) : 0);
    const x = HD_WIDTH - 208;
    drawStardewPanel(ctx, x, y, 192, 46, hot ? '#ffe89c' : '#f6e4bc');
    if (hot) drawPixelGlow(ctx, x + 96, y + 17, 38, 'honey', 0.28);
    drawGlint(ctx, x + 16, y + 19, hot ? 4 : 2, hot ? '#df7d32' : '#b57b48');
    drawGlint(ctx, x + 175, y + 19, hot ? 4 : 2, hot ? '#df7d32' : '#b57b48');
    drawPixelText(
      ctx,
      `COMBO ×${count}!`,
      x + 96,
      y + 7,
      hot ? '#b52f20' : '#8c3c14',
      21,
      'center',
      '#fff5cc',
      142
    );
    drawPixelMeter(ctx, x + 12, y + 32, 168, 8, state.player.comboDecayTimer / COMBO_COUNTER_DECAY,
      hot ? '#be402b' : '#c58237', '#ffde83');
  }

  private bakeMinimapTerrain(
    { tiles }: GameState, palette: BiomePalette, width: number, height: number, scaleX: number, scaleY: number,
  ): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = palette.skyTop;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(15, 16, 32, 0.48)';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(240, 234, 198, 0.1)';
    for (let x = 14; x < width; x += 16) {
      for (let y = 12; y < height; y += 12) ctx.fillRect(x, y, 1, 1);
    }

    const tileW = Math.max(1, Math.ceil(TILE_SIZE * scaleX));
    const tileH = Math.max(2, Math.ceil(TILE_SIZE * scaleY));
    for (let ty = 0; ty < tiles.length; ty++) {
      const row = tiles[ty];
      for (let tx = 0; tx < row.length; tx++) {
        const tile = row[tx];
        if (tile === TileType.Air) continue;
        const x = Math.floor(tx * TILE_SIZE * scaleX);
        const y = Math.floor(ty * TILE_SIZE * scaleY);
        ctx.fillStyle = tile === TileType.Ground ? palette.dirtMid : tile === TileType.Brick ? palette.brickMid
          : tile === TileType.Water ? palette.waterMid : tile === TileType.Lava ? '#ff6b24' : '#d99a4e';
        ctx.fillRect(x, y, tileW, tileH);
        if (tiles[ty - 1]?.[tx] === TileType.Air) {
          ctx.fillStyle = tile === TileType.Ground ? palette.grassTop : tile === TileType.Brick ? palette.brickLight
            : tile === TileType.Water ? palette.waterTop : tile === TileType.Lava ? '#ffcf70' : '#f3c58b';
          ctx.fillRect(x, y, tileW, 1);
        }
      }
    }
    return canvas;
  }

  private drawMinimapHD(ctx: CanvasRenderingContext2D, state: GameState, t: number): void {
    const panelX = HD_WIDTH - 318;
    const panelY = 14;
    const panelW = 302;
    const panelH = 120;
    drawStardewPanel(ctx, panelX, panelY, panelW, panelH);

    drawPixelText(ctx, state.level.shortName, panelX + 14, panelY + 10, UI_COLORS.inkDark, 14, 'left', '');
    drawPixelText(
      ctx,
      `得分 ${String(state.player.score).padStart(5, '0')}`,
      panelX + panelW - 14,
      panelY + 10,
      UI_COLORS.inkWarm,
      14,
      'right',
      ''
    );

    const mx = panelX + 12;
    const my = panelY + 32;
    const mw = panelW - 24;
    const mh = 76;

    const palette = BIOME_PALETTES[state.level.biome];
    drawItemWell(ctx, mx - 3, my - 3, mw + 6, mh + 6, palette.skyTop);
    ctx.save();
    ctx.beginPath();
    ctx.rect(mx, my, mw, mh);
    ctx.clip();
    const { widthTiles, heightTiles } = state.level;
    const scaleX = mw / (widthTiles * TILE_SIZE);
    const scaleY = mh / (heightTiles * TILE_SIZE);
    if (this.minimapTerrain?.tiles !== state.tiles) {
      this.minimapTerrain = {
        tiles: state.tiles,
        canvas: this.bakeMinimapTerrain(state, palette, mw, mh, scaleX, scaleY),
      };
    }
    ctx.drawImage(this.minimapTerrain.canvas, mx, my);

    // Pipes (bright green dots)
    for (const pipe of state.pipes) {
      ctx.fillStyle = '#6cf06c';
      ctx.fillRect(mx + Math.round(pipe.x * scaleX), my + Math.round(pipe.y * scaleY), 3, 4);
    }

    // Checkpoints
    for (const cp of state.checkpoints) {
      ctx.fillStyle = cp.lit ? '#ff9d2e' : '#a8a096';
      ctx.fillRect(mx + Math.round(cp.tileX * TILE_SIZE * scaleX) - 1, my + Math.round(cp.tileY * TILE_SIZE * scaleY) - 2, 4, 4);
    }

    // Chests & Weapon Pedestals
    for (const ch of state.chests) {
      if (ch.opened) continue;
      ctx.fillStyle = '#ffd852';
      ctx.fillRect(mx + Math.round(ch.x * scaleX), my + Math.round(ch.y * scaleY), 3, 3);
    }
    for (const ped of state.weaponPedestals) {
      if (ped.pickedUp) continue;
      ctx.fillStyle = '#7ef2ff';
      ctx.fillRect(mx + Math.round(ped.x * scaleX), my + Math.round(ped.y * scaleY), 4, 4);
    }

    // Enemies & Boss
    for (const e of state.enemies) {
      if (!e.alive) continue;
      const ex = mx + Math.round(e.x * scaleX);
      const ey = my + Math.round(e.y * scaleY);
      if (isBossKind(e.kind) || e.kind === 'rock_golem') {
        drawGlint(ctx, ex + 1, ey + 1, 3, Math.sin(t * 8) > 0 ? '#ff4f7b' : '#ffe46b');
      } else {
        ctx.fillStyle = '#f04a4a';
        ctx.fillRect(ex, ey, 3, 3);
      }
    }

    // Clues (pulsing gold star)
    for (const clue of state.cluesOnMap) {
      if (clue.collected) continue;
      drawGlint(ctx, mx + Math.round(clue.x * scaleX), my + Math.round(clue.y * scaleY), 2,
        Math.sin(t * 7) > -0.2 ? '#fff480' : '#ffaa33');
    }

    // Seal Pedestal
    if (state.level.sealPedestalTileX && !state.sealUnlocked) {
      ctx.fillStyle = '#d482ff';
      ctx.fillRect(mx + Math.round(state.level.sealPedestalTileX * TILE_SIZE * scaleX), my + 4, 3, mh - 8);
    }

    // Jett & Dandan
    ctx.fillStyle = '#e8c78d';
    ctx.fillRect(mx + Math.round(state.cat.x * scaleX), my + Math.round(state.cat.y * scaleY), 3, 3);
    const px = mx + Math.round(state.player.x * scaleX);
    const py = my + Math.round(state.player.y * scaleY);
    ctx.fillStyle = '#231d2e';
    ctx.fillRect(px - 2, py - 2, 5, 5);
    drawGlint(ctx, px, py, 2, Math.sin(t * 9) > -0.3 ? '#ffffff' : '#ffdf80');

    // Camera viewport outline
    const vx = mx + Math.round(state.cameraX * scaleX);
    const vy = my + Math.round(state.cameraY * scaleY);
    const vw = Math.min(mw, Math.round(WORLD_VIEW_W * scaleX));
    const vh = Math.min(mh, Math.round(WORLD_VIEW_H * scaleY));
    ctx.fillStyle = 'rgba(255, 245, 200, 0.7)';
    ctx.fillRect(vx, vy, vw, 1);
    ctx.fillRect(vx, vy + vh - 1, vw, 1);
    ctx.fillRect(vx, vy, 1, vh);
    ctx.fillRect(vx + vw - 1, vy, 1, vh);
    ctx.restore();
  }

  private drawSpeakerPortraitHD(
    ctx: CanvasRenderingContext2D,
    speaker: DialogueSpeaker,
    x: number,
    y: number
  ): void {
    const fill = speaker === 'boss' || speaker === 'golem' ? '#ce9b8d'
      : speaker === 'xiaojing' ? '#b6cbb2' : '#e8cf9d';
    drawStardewPanel(ctx, x, y, 108, 108);
    drawItemWell(ctx, x + 7, y + 7, 94, 94, fill);
    ctx.fillStyle = 'rgba(255, 245, 218, 0.23)';
    ctx.fillRect(x + 13, y + 14, 82, 1);
    ctx.fillStyle = 'rgba(95, 57, 47, 0.15)';
    ctx.fillRect(x + 20, y + 83, 68, 7);
    ctx.fillRect(x + 26, y + 81, 56, 11);
    ctx.imageSmoothingEnabled = false;

    if (speaker === 'dandan') {
      ctx.drawImage(this.atlas.dandan.idle[0].normal, x + 10, y + 16, 90, 74);
    } else if (speaker === 'jett') {
      ctx.drawImage(this.atlas.cat.idle[0].normal, x + 8, y + 24, 92, 60);
    } else if (speaker === 'xiaojing') {
      ctx.drawImage(this.atlas.xiaoJing.wave.normal, x + 14, y + 12, 80, 80);
    } else if (speaker === 'boss') {
      ctx.drawImage(this.atlas.enemies.boss1.idle.normal, x + 8, y + 20, 92, 64);
    } else if (speaker === 'golem') {
      ctx.drawImage(this.atlas.enemies.rock_golem.normal, x + 12, y + 14, 84, 78);
    } else if (speaker === 'pedestal') {
      ctx.fillStyle = '#7d6b63';
      ctx.fillRect(x + 26, y + 18, 56, 72);
      ctx.fillStyle = '#ffe56b';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(x + 34 + (i % 3) * 14, y + 32 + Math.floor(i / 3) * 20, 8, 14);
      }
    } else {
      ctx.drawImage(this.atlas.mushrooms.golden.normal, x + 22, y + 22, 64, 64);
    }
    drawGlint(ctx, x + 10, y + 10, 3, '#e6b970');
    drawGlint(ctx, x + 97, y + 97, 3, '#e6b970');
  }

  private drawDialogueBoxHD(ctx: CanvasRenderingContext2D, state: GameState, t: number, touchMode: boolean): void {
    const line = state.dialogueQueue[0];
    if (!line) return;
    if (line.speaker === 'letter') {
      this.drawLetterHD(ctx, line, state.dialogueCharCount, touchMode);
      return;
    }

    const bx = 96;
    const by = HD_HEIGHT - 164;
    const bw = HD_WIDTH - 192;
    const bh = 148;
    drawStardewPanel(ctx, bx, by, bw, bh);

    this.drawSpeakerPortraitHD(ctx, line.speaker, bx + 20, by + 20);
    drawPixelText(ctx, line.name, bx + 148, by + 18, '#8c3416', 21, 'left', '');

    const visible = line.text.slice(0, Math.floor(state.dialogueCharCount));
    const wrapped = wrapChineseText(visible, 42);
    wrapped.slice(0, 3).forEach((row, idx) => {
      drawPixelText(ctx, row, bx + 148, by + 50 + idx * 27, UI_COLORS.inkDark, 19, 'left', '');
    });

    if (Math.sin(t * 7) > -0.2) {
      drawPixelText(ctx, touchMode ? '▼ 轻触继续' : '▼ 空格或点击继续', bx + bw - 26, by + bh - 28, UI_COLORS.inkWarm, 14, 'right', '');
    }
  }

  private drawLetterHD(
    ctx: CanvasRenderingContext2D,
    line: DialogueLine,
    visibleChars: number,
    touchMode: boolean
  ): void {
    const x = 296;
    const y = 148;
    const w = 688;
    const h = 410;
    const finished = visibleChars >= line.text.length - 1;
    ctx.fillStyle = 'rgba(38, 29, 40, 0.34)';
    ctx.fillRect(0, 0, HD_WIDTH, HD_HEIGHT);
    drawStardewPanel(ctx, x, y, w, h, '#fff4d8');
    drawEnvelope(ctx, x + 43, y + 35, 4);
    drawPixelText(ctx, line.name, x + 122, y + 34, '#7b3628', 30, 'left', '');
    ctx.fillStyle = '#e3c38c';
    ctx.fillRect(x + 40, y + 95, w - 80, 2);

    let rowY = y + 124;
    for (const paragraph of line.text.slice(0, Math.floor(visibleChars)).split('\n')) {
      for (const row of wrapChineseText(paragraph, 25)) {
        drawPixelText(ctx, row, x + 44, rowY, UI_COLORS.inkDark, 23, 'left', '');
        rowY += 34;
      }
      rowY += 12;
    }
    if (finished) {
      drawPixelText(ctx, '小井留', x + w - 44, y + 320, '#884235', 21, 'right', '');
    }
    const action = finished ? '收好信' : '显示全文';
    const input = touchMode ? '轻触' : '空格或点击';
    drawPixelText(ctx, `${input} · ${action}`, x + 44, y + h - 48, '#77543c', 17, 'left', '');
  }

  private drawJournalOverlayHD(ctx: CanvasRenderingContext2D, state: GameState): void {
    ctx.fillStyle = 'rgba(20, 12, 8, 0.58)';
    ctx.fillRect(0, 0, HD_WIDTH, HD_HEIGHT);

    const jx = 92;
    const jy = 52;
    const jw = 1096;
    const jh = 616;
    drawStardewPanel(ctx, jx, jy, jw, jh, '#f8e9c6');

    ctx.fillStyle = '#c49b5e';
    ctx.fillRect(jx + jw / 2 - 2, jy + 22, 4, jh - 44);

    // Left Page: 6 Clues of Xiao Jing
    drawPixelText(
      ctx,
      `★ 小井的 6 件线索手账 (${state.player.clues.length}/${ALL_CLUE_IDS.length})`,
      jx + jw / 4,
      jy + 22,
      '#7a2f15',
      21,
      'center',
      ''
    );

    ALL_CLUE_IDS.forEach((cid, idx) => {
      const cy = jy + 62 + idx * 84;
      const found = state.player.clues.includes(cid);
      const meta = CLUE_META[cid];

      ctx.fillStyle = found ? '#ebd29d' : '#e0caa0';
      ctx.fillRect(jx + 24, cy, 496, 76);
      ctx.fillStyle = '#b58d52';
      ctx.fillRect(jx + 24, cy + 74, 496, 2);

      if (found) {
        ctx.drawImage(this.atlas.clues[cid].normal, jx + 34, cy + 12, 34, 30);
        drawPixelText(ctx, `${meta.name}  [✓ 已找到]`, jx + 78, cy + 8, '#2d6e1d', 16, 'left', '');
        const lines = wrapChineseText(meta.noteText, 30);
        lines.slice(0, 2).forEach((ln, li) => {
          drawPixelText(ctx, ln, jx + 78, cy + 31 + li * 20, UI_COLORS.inkDark, 13, 'left', '');
        });
      } else {
        drawPixelText(ctx, `??? 未发现线索 #${idx + 1}`, jx + 38, cy + 14, '#8c6642', 16, 'left', '');
        drawPixelText(ctx, `出没地点：${meta.location}`, jx + 38, cy + 42, UI_COLORS.inkWarm, 14, 'left', '');
      }
    });

    // Right Page: 6 Weapons + 3 Mushrooms + Totem & Mechanics Guide
    const rx = jx + jw / 2 + 28;
    drawPixelText(ctx, '✦ 六大神器与冒险图鉴 ✦', rx + 245, jy + 22, '#7a2f15', 21, 'center', '');

    const allWeapons = ['sword', 'slingshot', 'boomerang', 'wand', 'hammer', 'pumpkin'] as const;
    allWeapons.forEach((wk, idx) => {
      const wy = jy + 64 + idx * 42;
      const unlocked = state.player.unlockedWeapons.includes(wk);
      const info = WEAPON_CATALOG[wk];
      ctx.drawImage(this.atlas.weapons[wk].normal, rx, wy + 2, 30, 30);
      drawPixelText(
        ctx,
        `${info.name} [${info.tag}]${unlocked ? ' ✓' : ''}`,
        rx + 40,
        wy,
        unlocked ? '#8c3114' : '#7d634a',
        15,
        'left',
        ''
      );
      drawPixelText(ctx, info.desc, rx + 40, wy + 20, UI_COLORS.inkWarm, 12, 'left', '');
    });

    // Mushrooms
    const mushOrder: Array<'red' | 'glow' | 'golden'> = ['red', 'glow', 'golden'];
    mushOrder.forEach((mk, idx) => {
      const my = jy + 328 + idx * 40;
      ctx.drawImage(this.atlas.mushrooms[mk].normal, rx, my, 30, 30);
      drawPixelText(ctx, MUSHROOM_INFO[mk].name, rx + 40, my, UI_COLORS.inkDark, 15, 'left', '');
      drawPixelText(ctx, MUSHROOM_INFO[mk].effectDesc, rx + 40, my + 19, UI_COLORS.inkWarm, 12, 'left', '');
    });

    // Totem & Controls
    ctx.drawImage(this.atlas.totem.normal, rx, jy + 458, 34, 34);
    drawPixelText(ctx, '黄金不死图腾：阵亡时原地满状态复活并震飞怪物！', rx + 42, jy + 465, '#9c5712', 14, 'left', '');
    drawPixelText(ctx, '• 战斗技巧：三连击(J)、空中下劈弹跳(S+J)、疾风冲刺(Shift)', rx, jy + 506, UI_COLORS.inkDark, 13, 'left', '');
    drawPixelText(ctx, '• 趣味探索：按 [S] 钻入绿管道进秘室；按 [F] 换武器或拥抱 Jett', rx, jy + 532, UI_COLORS.inkDark, 13, 'left', '');
    drawPixelText(ctx, '按 [Tab] 或 [Esc] 关闭手账', jx + jw / 2, jy + jh - 32, '#7a3818', 15, 'center', '');
  }

  private drawVictoryReturnButton(ctx: CanvasRenderingContext2D, y: number, touchMode: boolean): void {
    const rect = { x: 492, y, w: 296, h: 52 };
    drawStardewPanel(ctx, rect.x, rect.y, rect.w, rect.h, '#d4eac2');
    drawPixelText(ctx, '回星露农舍', 640, y + 15, '#28583d', 20, 'center', '');
    if (!touchMode) {
      drawPixelText(ctx, '按空格或点击', 640, y + 65, UI_COLORS.inkWarm, 14, 'center', '');
    }
    this.interactiveButtons.push({ id: 'go_homestead', rect });
  }

  private drawCampaignVictoryHD(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    t: number,
    touchMode: boolean,
  ): void {
    ctx.fillStyle = 'rgba(29, 19, 38, 0.62)';
    ctx.fillRect(0, 0, HD_WIDTH, HD_HEIGHT);
    drawStardewPanel(ctx, 252, 108, 776, 500, '#fbebcd');
    drawPixelText(ctx, '救回小井啦！', 640, 135, '#8e4a3d', 36, 'center', '');

    ctx.fillStyle = '#d8b994';
    ctx.fillRect(384, 196, 512, 160);
    ctx.fillStyle = '#f6dcc0';
    ctx.fillRect(387, 199, 506, 154);
    ctx.fillStyle = '#e5baaa';
    ctx.fillRect(387, 314, 506, 39);
    ctx.fillStyle = '#d0a38b';
    ctx.fillRect(387, 314, 506, 2);
    const scene = [
      { sprite: this.atlas.dandan.eat.normal, x: 512 },
      { sprite: this.atlas.cat.loaf[0].normal, x: 640 },
      { sprite: this.atlas.xiaoJing.wave.flipped, x: 768 },
    ];
    for (const { sprite, x } of scene) {
      ctx.fillStyle = '#d3a28d';
      ctx.fillRect(x - 35, 323, 70, 6);
      ctx.drawImage(sprite, x - sprite.width * 2, 323 - sprite.height * 4, sprite.width * 4, sprite.height * 4);
    }
    const pulse = Math.sin(t * 3) > 0;
    const stars = [{ x: 431, y: 244 }, { x: 598, y: 224 }, { x: 699, y: 243 }, { x: 850, y: 226 }];
    for (const { x, y } of stars) {
      ctx.fillStyle = pulse ? '#fff7d9' : '#fdefc9';
      ctx.fillRect(x - 7, y, 15, 3);
      ctx.fillRect(x - 1, y - 6, 3, 15);
    }
    drawPixelText(ctx, '回家喝汤吧。以后小井会在院子里摆摊。', 640, 370, '#75463e', 18, 'center', '');

    const stats = [
      { label: '得分', value: String(state.player.score) },
      { label: '金币', value: String(state.player.coins) },
      { label: '最高连击', value: `×${state.player.bestCombo}` },
    ];
    for (let i = 0; i < stats.length; i++) {
      const x = 493 + i * 147;
      drawPixelText(ctx, stats[i].label, x, 421, UI_COLORS.inkWarm, 15, 'center', '');
      drawPixelText(ctx, stats[i].value, x, 446, '#3e3a62', 21, 'center', '');
    }
    this.drawVictoryReturnButton(ctx, 505, touchMode);
  }

  private drawBossRushVictoryHD(ctx: CanvasRenderingContext2D, state: GameState, touchMode: boolean): void {
    ctx.fillStyle = 'rgba(20, 18, 38, 0.74)';
    ctx.fillRect(0, 0, HD_WIDTH, HD_HEIGHT);
    drawStardewPanel(ctx, 308, 106, 664, 506, '#f1e3dc');

    const noHit = !state.bossRushTookDamage;
    ctx.fillStyle = '#63465b';
    ctx.fillRect(605, 154, 70, 46);
    ctx.fillRect(614, 145, 52, 64);
    ctx.fillStyle = noHit ? '#eeba6c' : '#bca6c6';
    ctx.fillRect(622, 174, 36, 16);
    ctx.fillRect(622, 166, 7, 10);
    ctx.fillRect(636, 159, 8, 17);
    ctx.fillRect(651, 166, 7, 10);
    ctx.fillStyle = noHit ? '#fff4ba' : '#f8e4fc';
    ctx.fillRect(625, 184, 30, 3);
    ctx.fillRect(638, 172, 4, 4);

    drawPixelText(ctx, '六王连战完成', 640, 221, '#54415f', 34, 'center', '');
    if (noHit) drawPixelText(ctx, '无伤金冠', 640, 267, '#86551f', 17, 'center', '');
    const best = state.saveData.stats.bossRushBestTime ?? state.bossRushTimer;
    const times = [
      { label: '本次用时', value: state.bossRushTimer, x: 514 },
      { label: '最好成绩', value: best, x: 766 },
    ];
    for (const { label, value, x } of times) {
      ctx.fillStyle = '#e9d8da';
      ctx.fillRect(x - 103, 309, 206, 79);
      drawPixelText(ctx, label, x, 321, '#725365', 15, 'center', '');
      drawPixelText(ctx, `${value.toFixed(1)} 秒`, x, 348, '#3e3259', 24, 'center', '');
    }
    drawPixelText(ctx, `得分 ${state.player.score}    金币 ${state.player.coins}    最高连击 ×${state.player.bestCombo}`, 640, 426, '#583b56', 16, 'center', '');
    this.drawVictoryReturnButton(ctx, 502, touchMode);
  }

  private drawOverlaysHD(ctx: CanvasRenderingContext2D, state: GameState, t: number, touchMode: boolean): void {
    if (state.mode === 'title') {
      const checkpoint = getAdventureCheckpoint(state.saveData);
      const resumeIndex = checkpoint?.levelIndex ?? (state.player.clues.length > 0
        ? getAdventureResumeIndex(state.player.clues, state.saveData.xiaoJingRescued) : null);
      ctx.save();
      for (let band = 0; band < 8; band++) {
        ctx.globalAlpha = 0.31 * (1 - band / 8);
        ctx.fillStyle = '#22233e';
        ctx.fillRect(0, band * 24, HD_WIDTH, 24);
      }
      for (let i = 0; i < 24; i++) {
        const x = 36 + i * 52 + Math.round(Math.sin(t * 0.9 + i * 1.8) * 15);
        const y = 338 + (i * 71) % 260 + Math.round(Math.sin(t * 1.6 + i) * 12);
        ctx.globalAlpha = 0.2 + (1 + Math.sin(t * 2.4 + i * 2.7)) * 0.21;
        if (i % 4 === 0) drawGlint(ctx, x, y, 3, '#ffd78b');
        else {
          ctx.fillStyle = i % 2 === 0 ? '#ffe5a3' : '#cef2d1';
          ctx.fillRect(x, y, 3, 3);
        }
      }
      ctx.restore();

      drawStardewPanel(ctx, 390, 22, 500, 92, '#f4d79b');
      ctx.fillStyle = '#c99358';
      ctx.fillRect(474, 34, 332, 1);
      ctx.fillRect(474, 97, 332, 1);
      drawGlint(ctx, 474, 97, 3, '#b8834a');
      drawGlint(ctx, 806, 97, 3, '#b8834a');
      drawPixelGlow(ctx, 844, 66, 38, 'honey', 0.25 + Math.sin(t * 3) * 0.07);
      ctx.drawImage(this.atlas.mushrooms.red.normal, 416, 46, 42, 42);
      ctx.drawImage(this.atlas.totem.normal, 822, 42, 44, 48);
      drawPixelText(ctx, '蛋 蛋 闯 关 记', 640, 43, '#783719', 44, 'center', '#af6c40', 340, '#fff0bd');

      // 6 Clickable Biome Stage Cards (2x3 grid)
      ALL_LEVELS.forEach((lvl, idx) => {
        const card = TITLE_LEVEL_CARDS[idx];
        const selected = state.selectedTitleLevel === idx;
        const clueId = lvl.clues[0]?.clueId;
        const clueFound = clueId ? state.player.clues.includes(clueId) : false;

        drawStardewPanel(
          ctx,
          card.x,
          card.y,
          card.w,
          card.h,
          selected ? '#ffeb9e' : '#ebd3a2'
        );
        const palette = BIOME_PALETTES[lvl.biome];
        const tileX = card.x + 10;
        const tileY = card.y + 10;
        drawItemWell(ctx, tileX, tileY, 36, 36, palette.skyMid, selected);
        ctx.fillStyle = palette.sunColor;
        ctx.fillRect(tileX + 24, tileY + 7, 5, 5);
        ctx.fillStyle = palette.farHill;
        ctx.fillRect(tileX + 2, tileY + 17, 32, 16);
        ctx.fillRect(tileX + 6, tileY + 13, 12, 4);
        ctx.fillStyle = palette.midHillShade;
        ctx.fillRect(tileX + 17, tileY + 20, 17, 13);
        ctx.fillStyle = palette.grassTop;
        ctx.fillRect(tileX + 2, tileY + 26, 32, 2);
        ctx.fillStyle = palette.dirtMid;
        ctx.fillRect(tileX + 2, tileY + 28, 32, 5);
        ctx.fillStyle = palette.pebble;
        ctx.fillRect(tileX + 11, tileY + 30, 4, 1);
        ctx.fillRect(tileX + 24, tileY + 31, 3, 1);
        if (selected) {
          drawGlint(ctx, card.x + card.w - 19, card.y + 18, Math.sin(t * 6) > 0 ? 4 : 3, '#bf8442');
        }
        drawPixelText(
          ctx,
          `[${idx + 1}] ${lvl.shortName}`,
          card.x + card.w / 2,
          card.y + 10,
          selected ? '#8c2d10' : UI_COLORS.inkDark,
          17,
          'center',
          ''
        );
        drawPixelText(
          ctx,
          idx === checkpoint?.levelIndex ? '从篝火继续' : idx === resumeIndex
            ? '从本关起点继续' : lvl.hasBoss && state.saveData.xiaoJingRescued
            ? '小井已回家' : clueFound ? '线索已找到' : touchMode ? '点按预览' : '点击或按数字键选关',
          card.x + card.w / 2,
          card.y + 34,
          clueFound ? '#2d7a22' : UI_COLORS.inkWarm,
          12,
          'center',
          ''
        );
      });

      const pulse = Math.sin(t * 4) > -0.25;
      drawStardewPanel(
        ctx,
        TITLE_START_BTN.x,
        TITLE_START_BTN.y,
        TITLE_START_BTN.w,
        TITLE_START_BTN.h,
        pulse ? '#ffe79c' : '#f2dcad'
      );
      drawPixelText(
        ctx,
        `▶ ${state.selectedTitleLevel === resumeIndex ? '续玩' : '出发'} · ${ALL_LEVELS[state.selectedTitleLevel].shortName}`,
        TITLE_START_BTN.x + TITLE_START_BTN.w / 2,
        TITLE_START_BTN.y + 14,
        '#572611',
        18,
        'center',
        ''
      );

      // Homestead Hub Button!
      drawStardewPanel(
        ctx,
        TITLE_HOMESTEAD_BTN.x,
        TITLE_HOMESTEAD_BTN.y,
        TITLE_HOMESTEAD_BTN.w,
        TITLE_HOMESTEAD_BTN.h,
        '#c8f2b6'
      );
      drawPixelText(
        ctx,
        '🏡 星露农舍 [B]',
        TITLE_HOMESTEAD_BTN.x + TITLE_HOMESTEAD_BTN.w / 2,
        TITLE_HOMESTEAD_BTN.y + 15,
        '#245916',
        17,
        'center',
        ''
      );

      // Boss Rush Quick Button!
      drawStardewPanel(
        ctx,
        TITLE_BOSSRUSH_BTN.x,
        TITLE_BOSSRUSH_BTN.y,
        TITLE_BOSSRUSH_BTN.w,
        TITLE_BOSSRUSH_BTN.h,
        '#ffd1d6'
      );
      drawPixelText(
        ctx,
        '⚔ 连战',
        TITLE_BOSSRUSH_BTN.x + TITLE_BOSSRUSH_BTN.w / 2,
        TITLE_BOSSRUSH_BTN.y + 15,
        '#7a1c28',
        16,
        'center',
        ''
      );
      return;
    }

    if (state.mode === 'paused') {
      ctx.fillStyle = 'rgba(22, 12, 8, 0.55)';
      ctx.fillRect(0, 0, HD_WIDTH, HD_HEIGHT);
      drawStardewPanel(ctx, 340, 174, 600, 348);
      drawPixelText(ctx, '游 戏 暂 停', 640, 198, UI_COLORS.inkDark, 30, 'center', '');
      drawPixelText(ctx, '按 P / Esc / Enter 继续冒险', 640, 246, UI_COLORS.inkWarm, 17, 'center', '');
      drawPixelText(
        ctx,
        '随时自由选关（保留线索与强化武器）：按数字键 1 ~ 6',
        640,
        286,
        '#386e24',
        15,
        'center',
        ''
      );
      drawPixelText(
        ctx,
        '[1]农场  [2]码头  [3]蘑菇林  [4]矿洞  [5]火山  [6]古遗迹',
        640,
        316,
        UI_COLORS.inkDark,
        15,
        'center',
        ''
      );
      drawPixelText(
        ctx,
        'J三连击 · 空中S+J下劈 · Shift冲刺 · Q切双武器 · R合体奥义 · F抱Jett',
        640,
        356,
        UI_COLORS.inkWarm,
        13,
        'center',
        ''
      );
      // Clickable Return to Homestead / Resume buttons!
      drawStardewPanel(ctx, 390, 422, 236, 48, '#c8f2b6');
      drawPixelText(ctx, '🏡 返回星露农舍 [B]', 508, 437, '#245916', 16, 'center', '');
      this.interactiveButtons.push({ id: 'go_homestead', rect: { x: 390, y: 422, w: 236, h: 48 } });

      drawStardewPanel(ctx, 654, 422, 236, 48, '#ffe79c');
      drawPixelText(ctx, '▶ 继续闯关', 772, 437, '#5c2610', 16, 'center', '');
      this.interactiveButtons.push({ id: 'resume_game', rect: { x: 654, y: 422, w: 236, h: 48 } });
      return;
    }

    if (state.mode === 'stage_clear') {
      ctx.fillStyle = 'rgba(22, 14, 8, 0.44)';
      ctx.fillRect(0, 0, HD_WIDTH, HD_HEIGHT);
      drawStardewPanel(ctx, 350, 198, 580, 266);
      drawPixelText(
        ctx,
        '✦ 关 卡 通 关 ✦',
        640,
        222,
        '#3e7a24',
        28,
        'center',
        ''
      );
      drawPixelText(
        ctx,
        `小井的线索 ${state.player.clues.length}/${ALL_CLUE_IDS.length}`,
        640,
        274,
        UI_COLORS.inkDark,
        16,
        'center',
        ''
      );
      drawPixelText(
        ctx,
        `当前得分: ${state.player.score}   金币: ${state.player.coins}   最高连击: ×${state.player.bestCombo}`,
        640,
        318,
        UI_COLORS.inkWarm,
        16,
        'center',
        ''
      );
      const primary = { x: 396, y: 387, w: 280, h: 50 };
      const ready = state.stageClearTimer > 0.7;
      const next = ALL_LEVELS[state.levelIndex + 1];
      drawStardewPanel(ctx, primary.x, primary.y, primary.w, primary.h, ready ? '#ffe79c' : '#ebd3a2');
      drawPixelText(ctx, `下一关 · ${next?.shortName ?? '完成冒险'}`,
        primary.x + primary.w / 2, 403, '#5b351b', 17, 'center', '');
      if (ready) this.interactiveButtons.push({ id: 'confirm_transition', rect: primary });
      const home = { x: 692, y: 387, w: 190, h: 50 };
      drawStardewPanel(ctx, home.x, home.y, home.w, home.h, '#c8f2b6');
      drawPixelText(ctx, '回农舍', home.x + home.w / 2, 403, '#245916', 17, 'center', '');
      this.interactiveButtons.push({ id: 'go_homestead', rect: home });
      return;
    }

    if (state.mode === 'victory') {
      if (state.isBossRush) this.drawBossRushVictoryHD(ctx, state, touchMode);
      else this.drawCampaignVictoryHD(ctx, state, t, touchMode);
      return;
    }

    if (state.mode === 'gameover') {
      const hasLit = state.checkpoints.some((c) => c.lit);
      ctx.fillStyle = 'rgba(26, 10, 10, 0.58)';
      ctx.fillRect(0, 0, HD_WIDTH, HD_HEIGHT);
      const panel = touchMode ? { x: 134, y: 62, w: 1012, h: 596 } : { x: 330, y: 200, w: 620, h: 268 };
      drawStardewPanel(ctx, panel.x, panel.y, panel.w, panel.h);
      drawPixelText(ctx, '蛋蛋体力耗尽了...', 640, touchMode ? 100 : 226, '#b5322e', touchMode ? 48 : 30, 'center', '');
      drawPixelText(ctx, '小狸花 Jett 轻轻蹭了蹭蛋蛋，鼓励你再站起来！',
        640, touchMode ? 172 : 282, UI_COLORS.inkDark, touchMode ? 29 : 18, 'center', '');

      const retry = touchMode
        ? { x: 178, y: 245, w: hasLit ? 446 : 924, h: 164 }
        : { x: hasLit ? 362 : 410, y: 374, w: hasLit ? 170 : 250, h: 54 };
      drawStardewPanel(ctx, retry.x, retry.y, retry.w, retry.h, '#ffe79c');
      drawPixelText(ctx, hasLit ? '从篝火重试' : '重新挑战',
        retry.x + retry.w / 2, touchMode ? 309 : 391, '#5b351b', touchMode ? 36 : 18, 'center', '');
      this.interactiveButtons.push({ id: 'confirm_transition', rect: retry });
      if (hasLit) {
        const restart = touchMode
          ? { x: 656, y: 245, w: 446, h: 164 }
          : { x: 548, y: 374, w: 184, h: 54 };
        drawStardewPanel(ctx, restart.x, restart.y, restart.w, restart.h);
        drawPixelText(ctx, '从本关起点重来',
          restart.x + restart.w / 2, touchMode ? 309 : 391, UI_COLORS.inkDark, touchMode ? 36 : 16, 'center', '');
        this.interactiveButtons.push({ id: 'restart_stage', rect: restart });
      }
      const home = touchMode
        ? { x: 178, y: 439, w: 924, h: 164 }
        : { x: hasLit ? 748 : 676, y: 374, w: hasLit ? 170 : 194, h: 54 };
      drawStardewPanel(ctx, home.x, home.y, home.w, home.h, '#c8f2b6');
      drawPixelText(ctx, touchMode ? '回农舍' : '回农舍 [B]',
        home.x + home.w / 2, touchMode ? 501 : 391, '#245916', touchMode ? 40 : 17, 'center', '');
      this.interactiveButtons.push({ id: 'go_homestead', rect: home });
    }
  }
}
