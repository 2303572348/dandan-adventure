import { drawBiomeBackground, drawBiomeProp, drawBiomeWeather } from './biomeArt';
import { drawCustomBiomeBoss, drawJettCostumeOverlay } from './bossAndCostumeArt';
import { renderLevelEditorHD } from './editorRenderer';
import {
  drawAchievementToastsHD,
  drawBlessingDraftModalHD,
  drawBossIntroLetterboxHD,
  drawHomesteadModalHD,
  drawUltimateCutinHD,
  UIButton,
} from './homesteadOverlays';
import { BIOME_PALETTES, BiomePalette, UI_COLORS } from './palette';
import {
  drawBakedSprite,
  drawPixelLine,
  drawPixelText,
  drawStardewPanel,
} from './pixelRenderer';
import { getSpriteAtlas, SpriteAtlas } from './sprites';
import { BLESSING_MAP } from '../game/blessings';
import { getActiveWeapon, isBossKind } from '../game/combat';
import { findNearbyHomesteadStation } from '../game/homestead';
import { EditorState } from '../game/levelEditor';
import { ALL_LEVELS } from '../game/levels';
import { MUSHROOM_INFO } from '../game/mushroomSystem';
import { getWeaponDisplayName } from '../game/saveSystem';
import { ALL_CLUE_IDS, CLUE_META, WEAPON_CATALOG } from '../game/story';
import {
  ATTACK_DURATION,
  BUFF_DURATION,
  DialogueSpeaker,
  EnemyState,
  GameState,
  HD_HEIGHT,
  HD_WIDTH,
  MAX_MUSHROOM_POUCH,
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

export const TITLE_START_BTN: Rect = { x: 254, y: 266, w: 300, h: 48 };
export const TITLE_HOMESTEAD_BTN: Rect = { x: 568, y: 266, w: 224, h: 48 };
export const TITLE_BOSSRUSH_BTN: Rect = { x: 806, y: 266, w: 112, h: 48 };
export const TITLE_EDITOR_BTN: Rect = { x: 932, y: 266, w: 120, h: 48 };

function tileHash(x: number, y: number): number {
  return Math.abs(((x * 73856093) ^ (y * 19349663)) % 97);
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
  public interactiveButtons: UIButton[] = [];

  constructor() {
    this.atlas = getSpriteAtlas();
  }

  public render(ctx: CanvasRenderingContext2D, state: GameState, editor?: EditorState): void {
    this.interactiveButtons = [];

    if (state.mode === 'editor' && editor) {
      renderLevelEditorHD(ctx, editor, state.saveData, state.elapsedTime, this.interactiveButtons);
      drawAchievementToastsHD(ctx, state);
      return;
    }

    const palette = BIOME_PALETTES[state.level.biome];
    const t = state.elapsedTime;

    let shakeX = 0;
    let shakeY = 0;
    if (state.shakeTimer > 0) {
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

    drawBiomeBackground(ctx, state.level.biome, palette, camX, t);

    for (const prop of state.level.props) {
      if (prop.layer === 'back') {
        drawBiomeProp(ctx, prop, camX, camY, state.level.biome, t);
      }
    }

    this.drawUpdrafts(ctx, state, camX, camY, t);
    this.drawTilemap(ctx, state, palette, camX, camY, t);
    this.drawMovingPlatforms(ctx, state, camX, camY);
    this.drawSwitches(ctx, state, camX, camY);
    this.drawPipesAndSpikes(ctx, state, camX, camY, t);
    this.drawBreakables(ctx, state, camX, camY);
    this.drawCheckpoints(ctx, state, camX, camY, t);
    this.drawSealPedestal(ctx, state, camX, camY, t);
    this.drawWeaponPedestals(ctx, state, camX, camY, t);
    this.drawChestsAndTotems(ctx, state, camX, camY, t);
    this.drawClues(ctx, state, camX, camY, t);
    this.drawMushrooms(ctx, state, camX, camY, t);
    this.drawXiaoJing(ctx, state, camX, camY, t);

    this.drawEntityShadows(ctx, state, camX, camY);
    this.drawCatJett(ctx, state, camX, camY, t);
    this.drawDandan(ctx, state, camX, camY);
    this.drawEnemies(ctx, state, camX, camY, t);
    this.drawProjectiles(ctx, state, camX, camY, t);
    this.drawSlashes(ctx, state, camX, camY);

    for (const prop of state.level.props) {
      if (prop.layer === 'front') {
        drawBiomeProp(ctx, prop, camX, camY, state.level.biome, t);
      }
    }

    this.drawParticles(ctx, state, camX, camY);
    this.drawAmbientMotes(ctx, state, palette, camX, t);
    drawBiomeWeather(ctx, state.level.biome, camX, t);
    this.drawAtmosphereAndLights(ctx, state, palette, camX, camY, t);

    ctx.restore();

    // ========================================================
    // PASS B: Native 1280x720 Razor-Sharp HD UI & Typography Space!
    // ========================================================
    ctx.imageSmoothingEnabled = false;

    if (state.warpFlashTimer > 0) {
      ctx.fillStyle = `rgba(255, 252, 224, ${Math.min(0.65, state.warpFlashTimer * 2.2)})`;
      ctx.fillRect(0, 0, HD_WIDTH, HD_HEIGHT);
    }

    this.drawWorldPromptsHD(ctx, state, camX, camY, t);
    this.drawFloatingTextsHD(ctx, state, camX, camY);

    if (state.totemOverlayTimer > 0) {
      this.drawTotemReviveOverlayHD(ctx, state);
    }

    if (state.mode !== 'title') {
      this.drawHudHD(ctx, state, t);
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
      this.drawDialogueBoxHD(ctx, state, t);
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
    this.drawOverlaysHD(ctx, state, t);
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

        if (tile === TileType.Ground) {
          const depthTone = ty >= 18 ? p.dirtDark : p.dirtMid;
          ctx.fillStyle = depthTone;
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);

          if (h % 3 === 0) {
            ctx.fillStyle = ty >= 18 ? p.dirtMid : p.dirtLight;
            ctx.fillRect(sx + 2 + (h % 7), sy + 4 + (h % 5), 5, 3);
          }
          if (h % 4 === 1) {
            ctx.fillStyle = p.dirtDark;
            ctx.fillRect(sx + 3 + (h % 8), sy + 8 + (h % 4), 5, 3);
          }
          if (h % 5 === 2) {
            ctx.fillStyle = p.pebble;
            ctx.fillRect(sx + 4 + (h % 7), sy + 7 + (h % 4), 3, 2);
            ctx.fillStyle = p.dirtOutline;
            ctx.fillRect(sx + 4 + (h % 7), sy + 9 + (h % 4), 3, 1);
          }

          if (left === TileType.Air || left === TileType.Water || left === TileType.Lava) {
            ctx.fillStyle = p.dirtOutline;
            ctx.fillRect(sx, sy, 1, TILE_SIZE);
            ctx.fillStyle = p.dirtLight;
            ctx.fillRect(sx + 1, sy + 5, 1, TILE_SIZE - 5);
          }
          if (right === TileType.Air || right === TileType.Water || right === TileType.Lava) {
            ctx.fillStyle = p.dirtOutline;
            ctx.fillRect(sx + TILE_SIZE - 1, sy, 1, TILE_SIZE);
            ctx.fillStyle = p.dirtDark;
            ctx.fillRect(sx + TILE_SIZE - 2, sy + 5, 1, TILE_SIZE - 5);
          }

          if (above === TileType.Air || above === TileType.OneWayWood || above === TileType.OneWayMushroom) {
            ctx.fillStyle = p.dirtOutline;
            ctx.fillRect(sx, sy, TILE_SIZE, 1);
            ctx.fillStyle = p.grassTop;
            ctx.fillRect(sx, sy + 1, TILE_SIZE, 2);
            ctx.fillStyle = p.grassMid;
            ctx.fillRect(sx, sy + 3, TILE_SIZE, 2);
            ctx.fillStyle = p.grassShade;
            ctx.fillRect(sx, sy + 5, TILE_SIZE, 1);
            for (let gx = 1; gx < TILE_SIZE - 1; gx += 3) {
              const hang = ((tx * 7 + gx) % 3) + 1;
              ctx.fillStyle = gx % 2 === 0 ? p.grassMid : p.grassShade;
              ctx.fillRect(sx + gx, sy + 5, 2, hang);
            }
            if (h % 2 === 0 && state.level.biome !== 'dock') {
              ctx.fillStyle = p.grassTop;
              ctx.fillRect(sx + 3 + (h % 9), sy - 1, 1, 2);
            }
            if (h % 7 === 0) {
              ctx.fillStyle = state.level.biome === 'forest' ? '#8bf7ff' : '#fff4a3';
              ctx.fillRect(sx + 5 + (h % 6), sy - 1, 2, 2);
            }
          }
        } else if (tile === TileType.Brick) {
          ctx.fillStyle = p.brickDark;
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = p.brickMid;
          ctx.fillRect(sx + 1, sy + 1, 6, 6);
          ctx.fillRect(sx + 8, sy + 1, 7, 6);
          ctx.fillRect(sx + 1, sy + 8, 9, 7);
          ctx.fillRect(sx + 11, sy + 8, 4, 7);
          ctx.fillStyle = p.brickLight;
          ctx.fillRect(sx + 1, sy + 1, 6, 1);
          ctx.fillRect(sx + 8, sy + 1, 7, 1);
          ctx.fillRect(sx + 1, sy + 8, 9, 1);
          if (above === TileType.Air) {
            ctx.fillStyle = p.grassTop;
            ctx.fillRect(sx, sy, TILE_SIZE, 2);
            ctx.fillStyle = p.grassMid;
            ctx.fillRect(sx + (h % 5), sy + 2, 6, 2);
          }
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
        } else if (tile === TileType.Water) {
          ctx.fillStyle = p.waterDeep;
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          if (above !== TileType.Water) {
            const waveShift = Math.round(Math.sin(t * 3.8 + tx * 1.1) * 1);
            ctx.fillStyle = p.waterMid;
            ctx.fillRect(sx, sy + 2 + waveShift, TILE_SIZE, TILE_SIZE - 2);
            ctx.fillStyle = p.waterTop;
            ctx.fillRect(sx, sy + 2 + waveShift, TILE_SIZE, 2);
            const glintX = Math.floor((t * 16 + tx * 9) % (TILE_SIZE - 4));
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(sx + glintX, sy + 3 + waveShift, 4, 1);
          } else {
            ctx.fillStyle = p.waterMid;
            ctx.fillRect(sx + ((tx * 5) % 8), sy + 4, 5, 1);
          }
        } else if (tile === TileType.Lava) {
          // Bubbling incandescent molten lava!
          ctx.fillStyle = '#b52218';
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          if (above !== TileType.Lava) {
            const wave = Math.round(Math.sin(t * 4.2 + tx * 1.3) * 1);
            ctx.fillStyle = '#ff6b1a';
            ctx.fillRect(sx, sy + 2 + wave, TILE_SIZE, TILE_SIZE - 2);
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
      if (sx + mp.w < -20 || sx > WORLD_VIEW_W + 20) continue;

      const topC =
        mp.style === 'obsidian'
          ? '#755e70'
          : mp.style === 'minecart'
            ? '#8b95b0'
            : mp.style === 'raft'
              ? '#e0a55a'
              : '#cf8b44';
      const bodyC =
        mp.style === 'obsidian'
          ? '#423040'
          : mp.style === 'minecart'
            ? '#525a75'
            : '#945628';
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

  private drawSwitches(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    camX: number,
    camY: number
  ): void {
    for (const sw of state.switches) {
      const sx = Math.round(sw.x - camX);
      const sy = Math.round(sw.y - camY);
      if (sx < -30 || sx > WORLD_VIEW_W + 30) continue;

      ctx.fillStyle = '#3b241c';
      ctx.fillRect(sx, sy + 2, sw.w, 4);
      ctx.fillStyle = sw.pressed ? '#57c94f' : '#e84848';
      ctx.fillRect(sx + 2, sy + (sw.pressed ? 2 : 0), sw.w - 4, sw.pressed ? 2 : 4);
      ctx.fillStyle = sw.pressed ? '#b8ffa6' : '#ffb8a6';
      ctx.fillRect(sx + 3, sy + (sw.pressed ? 2 : 0), sw.w - 6, 1);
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

      // Subtle bobbing golden down arrow over pipe rim!
      const bob = Math.round(Math.sin(t * 5) * 2);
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
    }
  }

  private drawBreakables(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    camX: number,
    camY: number
  ): void {
    for (const b of state.breakables) {
      if (b.broken) continue;
      const sx = Math.round(b.x - camX);
      const sy = Math.round(b.y - camY);
      if (sx < -24 || sx > WORLD_VIEW_W + 24) continue;

      if (b.kind === 'crystal') {
        ctx.fillStyle = '#233659';
        ctx.fillRect(sx + 2, sy, 11, 15);
        ctx.fillStyle = '#73ecff';
        ctx.fillRect(sx + 4, sy + 1, 7, 13);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx + 5, sy + 2, 2, 5);
      } else if (b.kind === 'pumpkin_box') {
        ctx.fillStyle = '#471e0d';
        ctx.fillRect(sx + 1, sy + 2, 13, 13);
        ctx.fillStyle = '#eb7724';
        ctx.fillRect(sx + 2, sy + 3, 11, 11);
        ctx.fillStyle = '#ffad42';
        ctx.fillRect(sx + 4, sy + 3, 4, 10);
        ctx.fillStyle = '#4e9c35';
        ctx.fillRect(sx + 6, sy, 3, 3);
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

      if (cp.lit) {
        const f = Math.round(Math.sin(t * 14) * 2);
        const cx = x + 10;
        const cy = y - 12;
        const cg = ctx.createRadialGradient(cx, cy, 3, cx, cy, 28 + f);
        cg.addColorStop(0, 'rgba(255, 214, 110, 0.34)');
        cg.addColorStop(0.6, 'rgba(255, 174, 68, 0.12)');
        cg.addColorStop(1, 'rgba(255, 140, 48, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(cx, cy, 28 + f, 0, Math.PI * 2);
        ctx.fill();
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

    ctx.fillStyle = '#3c3038';
    ctx.fillRect(x - 4, y - 46, 26, 46);
    ctx.fillStyle = '#8f7d73';
    ctx.fillRect(x - 2, y - 44, 22, 44);
    ctx.fillStyle = '#b8a596';
    ctx.fillRect(x - 1, y - 43, 4, 42);
    ctx.fillStyle = '#6c5c55';
    ctx.fillRect(x - 6, y - 48, 30, 6);

    // 6 engraved clue sockets (2 rows x 3 cols)
    ALL_CLUE_IDS.forEach((cid, idx) => {
      const lit = state.player.clues.includes(cid) || state.sealUnlocked;
      const sx = x + 1 + (idx % 3) * 6;
      const sy = y - 37 + Math.floor(idx / 3) * 9;
      ctx.fillStyle = '#2d1e29';
      ctx.fillRect(sx, sy, 4, 6);
      ctx.fillStyle = lit ? '#ffe46b' : '#594854';
      ctx.fillRect(sx + 1, sy + 1, 2, 4);
    });

    if (!state.sealUnlocked) {
      const pulse = 0.35 + Math.sin(t * 5) * 0.14;
      ctx.fillStyle = `rgba(182, 125, 255, ${pulse})`;
      ctx.fillRect(x + 22, y - 165, 8, 165);
      ctx.fillStyle = `rgba(255, 230, 130, ${pulse + 0.15})`;
      ctx.fillRect(x + 25, y - 165, 2, 165);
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

      // Glowing stone pedestal base (silky radial glow!)
      ctx.fillStyle = '#3d3038';
      ctx.fillRect(sx + 1, sy + 10, 14, 6);
      ctx.fillStyle = '#9e8c82';
      ctx.fillRect(sx + 2, sy + 11, 12, 4);
      const pulse = 0.24 + Math.sin(t * 5 + ped.id) * 0.09;
      const pg = ctx.createRadialGradient(sx + 8, sy + 4, 2, sx + 8, sy + 4, 14);
      pg.addColorStop(0, `rgba(255, 234, 120, ${pulse})`);
      pg.addColorStop(1, 'rgba(255, 234, 120, 0)');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(sx + 8, sy + 4, 14, 0, Math.PI * 2);
      ctx.fill();

      const bob = Math.round(Math.sin(ped.bobPhase) * 2);
      drawBakedSprite(ctx, this.atlas.weapons[ped.weapon], sx + 2, sy - 3 + bob, 1, false);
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
      if (!chest.opened) {
        const pulse = 0.22 + Math.sin(t * 4.5) * 0.08;
        const cg = ctx.createRadialGradient(sx + 8, sy + 8, 2, sx + 8, sy + 8, 14);
        cg.addColorStop(0, `rgba(255, 224, 102, ${pulse})`);
        cg.addColorStop(1, 'rgba(255, 224, 102, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(sx + 8, sy + 8, 14, 0, Math.PI * 2);
        ctx.fill();
      }
      drawBakedSprite(
        ctx,
        chest.opened ? this.atlas.chest.open : this.atlas.chest.closed,
        sx,
        sy,
        1,
        false
      );
    }

    for (const totem of state.totems) {
      if (totem.collected) continue;
      const sx = Math.round(totem.x - camX);
      const sy = Math.round(totem.y - camY + Math.sin(totem.bobPhase) * 2);
      if (sx < -24 || sx > WORLD_VIEW_W + 24) continue;
      const tg = ctx.createRadialGradient(sx + 8, sy + 8, 2, sx + 8, sy + 8, 15);
      tg.addColorStop(0, 'rgba(255, 234, 110, 0.34)');
      tg.addColorStop(1, 'rgba(255, 234, 110, 0)');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.arc(sx + 8, sy + 8, 15, 0, Math.PI * 2);
      ctx.fill();
      drawBakedSprite(ctx, this.atlas.totem, sx, sy, 1, false);
    }
  }

  private drawClues(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    camX: number,
    camY: number,
    t: number
  ): void {
    for (const clue of state.cluesOnMap) {
      if (clue.collected) continue;
      const sx = Math.round(clue.x - camX);
      const sy = Math.round(clue.y - camY + Math.sin(clue.bobPhase) * 2.5);
      if (sx < -30 || sx > WORLD_VIEW_W + 30) continue;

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
        const mg = ctx.createRadialGradient(sx + 7, sy + 7, 2, sx + 7, sy + 7, 13);
        mg.addColorStop(
          0,
          m.kind === 'golden'
            ? `rgba(255, 224, 102, ${pulse})`
            : `rgba(110, 232, 255, ${pulse})`
        );
        mg.addColorStop(1, 'rgba(110, 232, 255, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(sx + 7, sy + 7, 13, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(30, 18, 12, 0.28)';
      ctx.fillRect(sx + 2, Math.round(m.y - camY) + 12, 10, 3);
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
      ctx.fillStyle = 'rgba(130, 232, 255, 0.24)';
      ctx.fillRect(sx - 6, sy - 7, 32, 32);
      ctx.fillStyle = '#9cf5ff';
      ctx.fillRect(sx - 5, sy - 7, 30, 1);
      ctx.fillRect(sx - 5, sy + 24, 30, 1);
      ctx.fillRect(sx - 6, sy - 6, 1, 30);
      ctx.fillRect(sx + 25, sy - 6, 1, 30);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx - 2, sy - 4, 4, 2);
    }
  }

  private drawEntityShadows(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    camX: number,
    camY: number
  ): void {
    ctx.fillStyle = 'rgba(26, 16, 12, 0.28)';
    if (state.player.onGround) {
      ctx.fillRect(Math.round(state.player.x - camX), Math.round(state.player.y + state.player.h - camY - 1), state.player.w, 3);
    }
    if (state.cat.onGround) {
      ctx.fillRect(Math.round(state.cat.x - camX + 1), Math.round(state.cat.y + state.cat.h - camY - 1), state.cat.w - 2, 3);
    }
    for (const e of state.enemies) {
      if (!e.alive || !e.onGround) continue;
      ctx.fillRect(Math.round(e.x - camX + 2), Math.round(e.y + e.h - camY - 1), e.w - 4, 3);
    }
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
    const catDrawY = Math.round(cat.y - camY - 1);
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

    // Dash wind afterimages!
    for (const img of p.dashAfterimages) {
      ctx.globalAlpha = (img.life / img.maxLife) * 0.48;
      drawBakedSprite(
        ctx,
        this.atlas.dandan.jump,
        Math.round(img.x - camX + (img.facing > 0 ? -4 : -6)),
        Math.round(img.y - camY - 1),
        img.facing,
        true
      );
    }
    ctx.globalAlpha = 1;

    const isInvulnBlink = p.invulnTimer > 0 && Math.floor(p.invulnTimer * 18) % 2 === 0;
    let spr = this.atlas.dandan.idle[Math.floor(p.animTime * 2.2) % 2];
    if (p.hurtTimer > 0) {
      spr = this.atlas.dandan.hurt;
    } else if (p.hugTimer > 0 || p.eatTimer > 0) {
      spr = this.atlas.dandan.eat;
    } else if (p.attackTimer > 0 && (weapon === 'sword' || weapon === 'hammer')) {
      const progress = (ATTACK_DURATION - p.attackTimer) / ATTACK_DURATION;
      spr = progress < 0.55 ? this.atlas.dandan.attack[0] : this.atlas.dandan.attack[1];
    } else if (!p.onGround) {
      spr = this.atlas.dandan.jump;
    } else if (Math.abs(p.vx) > 10) {
      spr = this.atlas.dandan.run[Math.floor(p.animTime * 10) % 4];
    }

    const offsetX = p.facing > 0 ? -4 : -6;
    const drawX = Math.round(p.x - camX + offsetX);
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

    if (isInvulnBlink) ctx.globalAlpha = 0.5;
    if (pipeScale < 0.99) {
      ctx.save();
      ctx.translate(drawX + 11, drawY + 18);
      ctx.scale(pipeScale, pipeScale);
      drawBakedSprite(ctx, spr, -11, -18, p.facing, p.hurtTimer > 0.16);
      ctx.restore();
    } else {
      drawBakedSprite(ctx, spr, drawX, drawY, p.facing, p.hurtTimer > 0.16);
    }
    if (isInvulnBlink) ctx.globalAlpha = 1;

    if (weapon !== 'sword' && p.hugTimer <= 0) {
      const wx = p.facing > 0 ? drawX + 15 : drawX - 3;
      drawBakedSprite(ctx, this.atlas.weapons[weapon], wx, drawY + 7, p.facing, false);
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
      if (sx < -64 || sx > WORLD_VIEW_W + 64) continue;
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
    // Elite subtle golden outline glow
    if (e.isElite && !flash) {
      ctx.fillStyle = 'rgba(255, 218, 84, 0.22)';
      ctx.fillRect(sx - 2, sy - 2, e.w + 4, e.h + 4);
    }

    const sqY = e.squashTimer > 0 ? 2 : 0;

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
        drawBakedSprite(ctx, this.atlas.enemies.rock_golem, sx + 1, sy + 6 + sqY, e.facing, flash);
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
          ctx.fillStyle = 'rgba(180, 96, 255, 0.22)';
          ctx.fillRect(sx - 5, sy + 2, 50, 34);
          const spr = e.state === 'telegraph' ? this.atlas.enemies.boss2.squish : this.atlas.enemies.boss2.idle;
          drawBakedSprite(ctx, spr, sx, sy + 8, e.facing, flash);
        } else {
          const pulse = 0.25 + Math.sin(t * 7) * 0.1;
          ctx.fillStyle = `rgba(255, 224, 102, ${pulse})`;
          ctx.fillRect(sx - 6, sy, 52, 36);
          drawBakedSprite(ctx, this.atlas.enemies.boss3.float, sx, sy + 6, e.facing, flash);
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
      const bw = e.kind === 'rock_golem' ? 30 : 16;
      const bx = sx + Math.floor((e.w - bw) / 2);
      const by = sy - 5;
      ctx.fillStyle = '#331a12';
      ctx.fillRect(bx - 1, by - 1, bw + 2, 4);
      ctx.fillStyle = '#703429';
      ctx.fillRect(bx, by, bw, 2);
      ctx.fillStyle = e.kind === 'rock_golem' ? '#6ceeff' : '#f0544f';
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
        ctx.fillStyle = '#38a3e8';
        ctx.fillRect(px - 6, py - 7, 12, 12);
        ctx.fillStyle = '#c9f8ff';
        ctx.fillRect(px - 5, py - 8, 10, 3);
      } else if (proj.kind === 'stalactite') {
        ctx.fillStyle = '#2d4670';
        ctx.fillRect(px - 4, py - 7, 8, 12);
        ctx.fillStyle = '#8ef5ff';
        ctx.fillRect(px - 3, py - 6, 6, 9);
        ctx.fillRect(px - 1, py + 3, 2, 4);
      } else if (proj.kind === 'magma_ball') {
        ctx.fillStyle = 'rgba(255, 107, 26, 0.4)';
        ctx.fillRect(px - 7, py - 7, 14, 14);
        ctx.fillStyle = '#ff591a';
        ctx.fillRect(px - 4, py - 4, 8, 8);
        ctx.fillStyle = '#fff599';
        ctx.fillRect(px - 2, py - 2, 4, 4);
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
        ctx.fillStyle = proj.kind === 'star' ? 'rgba(255, 232, 117, 0.35)' : 'rgba(224, 138, 255, 0.35)';
        ctx.fillRect(px - r - 2, py - r - 2, (r + 2) * 2, (r + 2) * 2);
        ctx.fillStyle = proj.color;
        ctx.fillRect(px - r, py - 1, r * 2, 3);
        ctx.fillRect(px - 1, py - r, 3, r * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px - 1, py - 1, 3, 3);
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
    }
  }

  private drawSlashes(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    camX: number,
    camY: number
  ): void {
    for (const sl of state.slashes) {
      const ratio = sl.life / sl.maxLife;
      const sx = Math.round(sl.x - camX);
      const sy = Math.round(sl.y - camY);
      const dir = sl.facing;
      ctx.globalAlpha = Math.min(1, ratio * 1.5);

      if (sl.isCatClaw) {
        for (let i = -1; i <= 1; i++) {
          drawPixelLine(ctx, sx - dir * 7, sy - 7 + i * 4, sx + dir * 8, sy + 5 + i * 4, i === 0 ? '#b8f7ff' : '#ffe478', 2);
        }
      } else if (sl.isDownSlash) {
        // Horizontal downward pogo crescent!
        drawPixelLine(ctx, sx - 12, sy - 2, sx - 4, sy + 6, '#7ef2ff', 3);
        drawPixelLine(ctx, sx - 4, sy + 6, sx + 4, sy + 6, '#ffffff', 3);
        drawPixelLine(ctx, sx + 4, sy + 6, sx + 12, sy - 2, '#7ef2ff', 3);
      } else {
        const scale = sl.isFinisher || sl.isHammer ? 1.45 : 1.0;
        const outerColor = sl.isHammer ? '#ff9c3b' : sl.isFinisher ? '#ffcf33' : '#f4c96b';
        const innerColor = sl.isFinisher ? '#ffffff' : '#fffbe6';
        const pts = [
          { dx: -2, dy: -11 },
          { dx: 6, dy: -9 },
          { dx: 11, dy: -4 },
          { dx: 12, dy: 2 },
          { dx: 8, dy: 8 },
          { dx: 1, dy: 11 },
        ];
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i];
          const b = pts[i + 1];
          drawPixelLine(ctx, sx + a.dx * scale * dir, sy + a.dy * scale, sx + b.dx * scale * dir, sy + b.dy * scale, outerColor, sl.isFinisher ? 4 : 3);
          drawPixelLine(ctx, sx + (a.dx + 1) * scale * dir, sy + a.dy * scale, sx + (b.dx + 1) * scale * dir, sy + b.dy * scale, innerColor, 2);
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D, state: GameState, camX: number, camY: number): void {
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x - camX), Math.round(pt.y - camY), pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
  }

  private drawAmbientMotes(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    p: BiomePalette,
    camX: number,
    t: number
  ): void {
    const count = state.level.biome === 'forest' || state.level.biome === 'volcano' ? 24 : 16;
    for (let i = 0; i < count; i++) {
      const speedX = state.level.biome === 'ruins' ? -14 : 7;
      const mx = ((((i * 49 + t * speedX - camX * 0.7) % WORLD_VIEW_W) + WORLD_VIEW_W) % WORLD_VIEW_W);
      const driftY = state.level.biome === 'volcano' ? -t * 16 : state.level.biome === 'ruins' ? t * 10 : 0;
      const my = ((((i * 37 + Math.sin(t * 1.4 + i) * 14 + driftY) % (WORLD_VIEW_H - 30)) + (WORLD_VIEW_H - 30)) % (WORLD_VIEW_H - 30)) + 20;
      const color = p.moteColors[i % p.moteColors.length];
      ctx.fillStyle = color;
      if (state.level.biome === 'forest' || state.level.biome === 'mine') {
        const pulse = 0.4 + 0.55 * Math.sin(t * 3.5 + i * 2.1);
        ctx.globalAlpha = pulse * 0.35;
        ctx.fillRect(Math.round(mx) - 2, Math.round(my) - 2, 5, 5);
        ctx.globalAlpha = pulse;
        ctx.fillRect(Math.round(mx), Math.round(my), 2, 2);
      } else {
        ctx.globalAlpha = 0.72;
        ctx.fillRect(Math.round(mx), Math.round(my), 2, 2);
      }
    }
    ctx.globalAlpha = 1;
  }

  private drawAtmosphereAndLights(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    p: BiomePalette,
    camX: number,
    camY: number,
    t: number
  ): void {
    ctx.fillStyle = p.ambientTint;
    ctx.fillRect(0, 0, WORLD_VIEW_W, WORLD_VIEW_H);
    for (const prop of state.level.props) {
      if (prop.kind !== 'lantern' && prop.kind !== 'campfire') continue;
      const lx = Math.round(prop.x - camX + (prop.kind === 'lantern' ? 13 : 10));
      const ly = Math.round(prop.y - camY - (prop.kind === 'lantern' ? 22 : 10));
      if (lx < -40 || lx > WORLD_VIEW_W + 40) continue;
      const pulse = Math.sin(t * 6 + prop.x) * 2;
      const r1 = Math.round(24 + pulse);
      const grad = ctx.createRadialGradient(lx, ly, 2, lx, ly, r1);
      grad.addColorStop(0, 'rgba(255, 232, 148, 0.26)');
      grad.addColorStop(0.55, 'rgba(255, 204, 102, 0.1)');
      grad.addColorStop(1, 'rgba(255, 188, 82, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(lx, ly, r1, 0, Math.PI * 2);
      ctx.fill();
    }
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
    t: number
  ): void {
    const p = state.player;

    // 0. Walkable Homestead Station Prompts & Xiao Jing Live Chatter Bubble!
    if (state.isHomestead && state.homesteadModal === null) {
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
    if (state.cat.speechText && state.mode === 'playing') {
      const pos = this.toScreen(state.cat.x + state.cat.w * 0.5, state.cat.y - 10, camX, camY);
      const text = state.cat.speechText;
      const boxW = Math.min(420, Math.max(190, text.length * 14 + 28));
      const bx = Math.max(18, Math.min(HD_WIDTH - boxW - 18, Math.round(pos.x - boxW / 2)));
      const by = Math.max(132, Math.round(pos.y - 54));
      drawStardewPanel(ctx, bx, by, boxW, 42, '#fff7de');
      drawPixelText(ctx, `Jett: ${text}`, bx + boxW / 2, by + 13, UI_COLORS.inkDark, 14, 'center', '');
    }

    // 2. Mario Warp Pipe hint when near
    for (const pipe of state.pipes) {
      if (Math.abs(p.x - pipe.x) < 42 && Math.abs(p.y - pipe.y) < 48) {
        const pos = this.toScreen(pipe.x + pipe.w * 0.5, pipe.y - 14, camX, camY);
        drawPixelText(
          ctx,
          `按 [S] 钻入 → ${pipe.label ?? '秘室'}`,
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
        const actionText = p.weapons[1] === null ? '走近自动装入副手!' : '按 [F] 替换当前手持武器';
        drawPixelText(ctx, actionText, cx + cardW / 2, cy + 45, '#2d7a22', 12, 'center', '');
      }
    }

    // 4. Clue Name Badges & Xiao Jing Label
    for (const clue of state.cluesOnMap) {
      if (clue.collected) continue;
      const pos = this.toScreen(clue.x + 8, clue.y - 12, camX, camY);
      if (pos.x < -80 || pos.x > HD_WIDTH + 80) continue;
      drawPixelText(ctx, `★ ${clue.name}`, pos.x, pos.y - 16, '#fff29c', 15, 'center');
    }

    for (const cp of state.checkpoints) {
      const dist = Math.abs(p.x - cp.tileX * TILE_SIZE);
      if (dist < 62) {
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
            ? '按 [F] 提交全部 6 件线索 · 解除王座封印!'
            : `六星封印石碑：需集齐小井线索 (${p.clues.length}/${ALL_CLUE_IDS.length})`,
          pos.x,
          pos.y + Math.sin(t * 4) * 4,
          ready ? '#ffe86b' : '#f2c2ff',
          17,
          'center'
        );
      }
    }

    if (state.xiaoJingPos) {
      const pos = this.toScreen(state.xiaoJingPos.x + 10, state.xiaoJingPos.y - 12, camX, camY);
      if (pos.x > -40 && pos.x < HD_WIDTH + 40) {
        drawPixelText(
          ctx,
          state.xiaoJingFreed ? '♥ 小井 ♥' : '小井 (求救中!)',
          pos.x,
          pos.y - 16,
          state.xiaoJingFreed ? '#ff9ec4' : '#a8f7ff',
          15,
          'center'
        );
      }
    }
  }

  private drawFloatingTextsHD(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    camX: number,
    camY: number
  ): void {
    for (const ft of state.floatingTexts) {
      const pos = this.toScreen(ft.x, ft.y, camX, camY);
      ctx.globalAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      drawPixelText(ctx, ft.text, pos.x, pos.y, ft.color, ft.size ?? 15, 'center', '#2d140c');
    }
    ctx.globalAlpha = 1;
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

  private drawHudHD(ctx: CanvasRenderingContext2D, state: GameState, t: number): void {
    const { player } = state;

    // Top-Left Native HD Stardew HUD Panel (with Human-Cat Bond Gauge!)
    drawStardewPanel(ctx, 16, 14, 524, 128);

    // 2.5x Crisp Rounded Egg Emblem
    ctx.drawImage(this.atlas.dandan.idle[0].normal, 24, 22, 44, 36);

    // 5+ Big Gleaming Stardew Pixel Hearts
    const heartCount = Math.ceil(player.maxHp / 2);
    const lowPulse = player.hp <= 3 ? Math.round(Math.sin(t * 10) * 2) : 0;
    for (let i = 0; i < heartCount; i++) {
      const hx = 74 + i * 24;
      const hy = 25 + (i === 0 ? lowPulse : 0);
      const heartHp = player.hp - i * 2;
      const spr =
        heartHp >= 2
          ? this.atlas.ui.heartFull
          : heartHp === 1
            ? this.atlas.ui.heartHalf
            : this.atlas.ui.heartEmpty;
      ctx.drawImage(spr.normal, hx, hy, 21, 19);
    }

    // Golden Undying Totem Slot
    const tx = 228;
    const ty = 21;
    ctx.fillStyle = player.hasTotem ? '#c9881c' : '#6e4526';
    ctx.fillRect(tx, ty, 36, 32);
    ctx.fillStyle = player.hasTotem ? '#fff3bd' : '#d6b680';
    ctx.fillRect(tx + 2, ty + 2, 32, 28);
    if (player.hasTotem) {
      ctx.drawImage(this.atlas.totem.normal, tx + 4, ty + 2, 26, 26);
    } else {
      drawPixelText(ctx, '图腾', tx + 18, ty + 9, '#8c6540', 11, 'center', '');
    }

    // Clues & Coins
    drawPixelText(
      ctx,
      `线索 ${player.clues.length}/${ALL_CLUE_IDS.length} [Tab]`,
      274,
      24,
      player.clues.length >= ALL_CLUE_IDS.length ? '#2d7a22' : UI_COLORS.inkDark,
      14,
      'left',
      ''
    );
    drawPixelText(ctx, `金币 ${player.coins}`, 426, 24, '#a85e10', 14, 'left', '');

    // Middle Row: Human-Cat Bond Ultimate Gauge (0..100%)
    const bondReady = player.bondEnergy >= 100;
    const bx = 28;
    const by = 58;
    const bw = 240;
    ctx.fillStyle = '#3b2112';
    ctx.fillRect(bx, by, bw, 15);
    ctx.fillStyle = '#6e472d';
    ctx.fillRect(bx + 2, by + 2, bw - 4, 11);
    const bFill = Math.round(((bw - 4) * Math.min(100, player.bondEnergy)) / 100);
    ctx.fillStyle = bondReady ? (Math.sin(t * 10) > 0 ? '#ffe552' : '#7ef2ff') : '#52d1f0';
    ctx.fillRect(bx + 2, by + 2, bFill, 11);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(bx + 2, by + 2, bFill, 3);
    drawPixelText(
      ctx,
      bondReady ? '★ 按 [R] 释放人猫合体奥义! ★' : `羁绊 ${player.bondEnergy}% (连击/抱Jett充能)`,
      bx + bw + 10,
      by + 1,
      bondReady ? '#b83214' : '#1d5673',
      13,
      'left',
      ''
    );

    // Bottom Row: 2-Slot Weapon Loadout ([1] / [2], Q swap) with Upgrade Stars!
    for (let slot = 0; slot < 2; slot++) {
      const wx = 28 + slot * 124;
      const wy = 80;
      const wk = player.weapons[slot];
      const active = player.activeSlot === slot;
      ctx.fillStyle = active ? '#e08b1b' : '#5e321a';
      ctx.fillRect(wx, wy, 118, 46);
      ctx.fillStyle = active ? '#fff4b8' : '#dfc189';
      ctx.fillRect(wx + 2, wy + 2, 114, 42);
      if (wk) {
        const wLv = player.weaponLevels[wk] ?? 1;
        const wName = getWeaponDisplayName(wk, wLv);
        ctx.drawImage(this.atlas.weapons[wk].normal, wx + 5, wy + 9, 26, 26);
        drawPixelText(
          ctx,
          `[${slot + 1}]${wName.slice(0, 5)}`,
          wx + 34,
          wy + 7,
          active ? '#8c2a0f' : UI_COLORS.inkDark,
          12,
          'left',
          ''
        );
        drawPixelText(
          ctx,
          '★'.repeat(wLv),
          wx + 34,
          wy + 24,
          wLv >= 3 ? '#d96b0f' : '#9c6821',
          12,
          'left',
          ''
        );
      } else {
        drawPixelText(ctx, `[${slot + 1}] 空武器槽`, wx + 59, wy + 15, '#8c6540', 13, 'center', '');
      }
    }

    // Red Mushroom Pouch [E]
    drawPixelText(ctx, '红菇[E]', 282, 95, UI_COLORS.inkWarm, 12, 'left', '');
    for (let i = 0; i < MAX_MUSHROOM_POUCH; i++) {
      const mx = 334 + i * 32;
      const my = 87;
      ctx.fillStyle = '#572d18';
      ctx.fillRect(mx, my, 28, 28);
      ctx.fillStyle = '#d9b575';
      ctx.fillRect(mx + 2, my + 2, 24, 24);
      const mk = player.pouch[i];
      if (mk) ctx.drawImage(this.atlas.mushrooms[mk].normal, mx + 2, my + 2, 24, 24);
    }

    // Jett live status + affinity level
    const jettStatus =
      state.cat.idleAction === 'loaf'
        ? '揣手手'
        : state.cat.lockedEnemyId !== null
          ? '锁敌中'
          : `Lv.${state.cat.affinityLevel}`;
    drawPixelText(ctx, `Jett:${jettStatus}`, 436, 95, '#2f6e24', 12, 'left', '');

    // Active Mushroom Buff Countdown Pills + Active Roguelike Blessings Strip!
    let buffY = 148;
    if (player.speedBuffTimer > 0) {
      drawStardewPanel(ctx, 16, buffY, 224, 32, '#dff9ff');
      const ratio = Math.min(1, player.speedBuffTimer / BUFF_DURATION);
      ctx.fillStyle = '#4fc8f0';
      ctx.fillRect(24, buffY + 23, Math.round(208 * ratio), 4);
      drawPixelText(ctx, `✦ 疾风移速 ${player.speedBuffTimer.toFixed(1)}s`, 26, buffY + 6, '#195a80', 14, 'left', '');
      buffY += 36;
    }
    if (player.attackSpeedBuffTimer > 0) {
      drawStardewPanel(ctx, 16, buffY, 224, 32, '#fff4cc');
      const ratio = Math.min(1, player.attackSpeedBuffTimer / BUFF_DURATION);
      ctx.fillStyle = '#e89d23';
      ctx.fillRect(24, buffY + 23, Math.round(208 * ratio), 4);
      drawPixelText(ctx, `✦ 狂攻射速 ${player.attackSpeedBuffTimer.toFixed(1)}s`, 26, buffY + 6, '#8a4612', 14, 'left', '');
      buffY += 36;
    }
    if (player.blessings.length > 0) {
      const names = player.blessings.map((b) => BLESSING_MAP[b]?.name ?? b).join(' · ');
      const pw = Math.min(524, Math.max(200, names.length * 13 + 48));
      drawStardewPanel(ctx, 16, buffY, pw, 28, '#f5e8ff');
      drawPixelText(ctx, `✦ 祝福：${names}`, 26, buffY + 6, '#5c2680', 12, 'left', '');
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
        14,
        'center',
        ''
      );
    }

    // All 6 Biome Bosses Health Bar (Top Center!)
    const activeBoss = state.enemies.find(
      (e) =>
        e.alive &&
        ((isBossKind(e.kind) && state.bossTriggered) ||
          (e.kind === 'rock_golem' && (state.bossTriggered || Math.abs(e.x - player.x) < 280)))
    );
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
          activeBoss.phase === 1 ? '#a8eb7c' : activeBoss.phase === 2 ? '#e6b3ff' : '#ffd86b'
        );
      } else if (activeBoss.kind === 'boss_scarecrow') {
        this.drawBossBarHD(ctx, '暴走南瓜稻草人', activeBoss.hp, activeBoss.maxHp, '#eb7b24', '#ffd873');
      } else if (activeBoss.kind === 'boss_crab') {
        this.drawBossBarHD(ctx, '海盗巨钳蟹船长', activeBoss.hp, activeBoss.maxHp, '#e04238', '#ff9e8a');
      } else if (activeBoss.kind === 'boss_mushroom') {
        this.drawBossBarHD(ctx, '幻光菌伞女王', activeBoss.hp, activeBoss.maxHp, '#8b5cf6', '#9ef7ff');
      } else if (activeBoss.kind === 'boss_lava_lizard') {
        this.drawBossBarHD(ctx, '熔岩炎魔蜥 (下劈踩背暴击!)', activeBoss.hp, activeBoss.maxHp, '#e8481c', '#ffe066');
      } else {
        this.drawBossBarHD(ctx, '矿洞领主 · 晶石岩石傀儡·觉醒', activeBoss.hp, activeBoss.maxHp, '#4ab8e0', '#a8f5ff');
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
    barLight: string
  ): void {
    // Perfectly centered in the gap between Left HUD (x=540) and Right Minimap (x=962)!
    const centerX = 751;
    const barW = 344;
    const bx = Math.round(centerX - barW / 2);
    const by = 38;
    drawStardewPanel(ctx, bx - 16, by - 24, barW + 32, 58);
    drawPixelText(ctx, title, centerX, by - 16, UI_COLORS.inkDark, 15, 'center', '');
    ctx.fillStyle = '#3d1e12';
    ctx.fillRect(bx, by + 10, barW, 14);
    ctx.fillStyle = '#6e3a29';
    ctx.fillRect(bx + 2, by + 12, barW - 4, 10);
    const fillW = Math.max(0, Math.round((hp / maxHp) * (barW - 4)));
    ctx.fillStyle = barColor;
    ctx.fillRect(bx + 2, by + 12, fillW, 10);
    ctx.fillStyle = barLight;
    ctx.fillRect(bx + 2, by + 12, fillW, 3);
  }

  private drawComboCounterHD(ctx: CanvasRenderingContext2D, state: GameState, t: number): void {
    const count = state.player.comboCount;
    if (count < 2) return;
    const pulse = count >= 6 ? Math.sin(t * 14) * 2 : 0;
    drawStardewPanel(ctx, HD_WIDTH - 208, 140 + pulse, 192, 46, count >= 6 ? '#ffe89c' : '#f6e4bc');
    drawPixelText(
      ctx,
      `COMBO ×${count}!`,
      HD_WIDTH - 112,
      148 + pulse,
      count >= 6 ? '#d1341f' : '#8c3c14',
      21,
      'center',
      '#fff5cc'
    );
    const ratio = state.player.comboDecayTimer / 3.8;
    ctx.fillStyle = count >= 6 ? '#e84838' : '#d98a29';
    ctx.fillRect(HD_WIDTH - 196, 177 + pulse, Math.round(168 * ratio), 4);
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

    ctx.fillStyle = '#33241c';
    ctx.fillRect(mx - 2, my - 2, mw + 4, mh + 4);
    ctx.fillStyle =
      state.level.biome === 'forest'
        ? '#1a2e42'
        : state.level.biome === 'mine'
          ? '#161a2e'
          : state.level.biome === 'volcano'
            ? '#381519'
            : state.level.biome === 'ruins'
              ? '#452b3b'
              : '#2f5e7d';
    ctx.fillRect(mx, my, mw, mh);

    const { tiles } = state;
    const { widthTiles, heightTiles } = state.level;
    const scaleX = mw / (widthTiles * TILE_SIZE);
    const scaleY = mh / (heightTiles * TILE_SIZE);

    for (let ty = 0; ty < heightTiles; ty++) {
      for (let tx = 0; tx < widthTiles; tx++) {
        const tile = tiles[ty][tx];
        if (tile === TileType.Air) continue;
        const px = mx + Math.floor(tx * TILE_SIZE * scaleX);
        const py = my + Math.floor(ty * TILE_SIZE * scaleY);
        const pw = Math.max(1, Math.ceil(TILE_SIZE * scaleX));
        const ph = Math.max(2, Math.ceil(TILE_SIZE * scaleY));
        if (tile === TileType.Ground) {
          ctx.fillStyle = ty > 0 && tiles[ty - 1][tx] === TileType.Air ? '#76c454' : '#855536';
        } else if (tile === TileType.Brick) {
          ctx.fillStyle = '#9c8976';
        } else if (tile === TileType.Water) {
          ctx.fillStyle = '#5ac2e8';
        } else if (tile === TileType.Lava) {
          ctx.fillStyle = '#ff6b24';
        } else {
          ctx.fillStyle = '#d99a4e';
        }
        ctx.fillRect(px, py, pw, ph);
      }
    }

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
      if (e.kind === 'boss_slime' || e.kind === 'rock_golem') {
        ctx.fillStyle = Math.sin(t * 8) > 0 ? '#ff4f7b' : '#ffe46b';
        ctx.fillRect(ex - 2, ey - 2, 7, 6);
      } else {
        ctx.fillStyle = '#f04a4a';
        ctx.fillRect(ex, ey, 3, 3);
      }
    }

    // Clues (pulsing gold star)
    for (const clue of state.cluesOnMap) {
      if (clue.collected) continue;
      ctx.fillStyle = Math.sin(t * 7) > -0.2 ? '#fff480' : '#ffaa33';
      ctx.fillRect(mx + Math.round(clue.x * scaleX) - 1, my + Math.round(clue.y * scaleY) - 1, 5, 5);
    }

    // Seal Pedestal
    if (state.level.sealPedestalTileX && !state.sealUnlocked) {
      ctx.fillStyle = '#d482ff';
      ctx.fillRect(mx + Math.round(state.level.sealPedestalTileX * TILE_SIZE * scaleX), my + 4, 3, mh - 8);
    }

    // Jett & Dandan
    ctx.fillStyle = '#e8c78d';
    ctx.fillRect(mx + Math.round(state.cat.x * scaleX), my + Math.round(state.cat.y * scaleY), 3, 3);
    ctx.fillStyle = Math.sin(t * 9) > -0.3 ? '#ffffff' : '#ffef9c';
    ctx.fillRect(mx + Math.round(state.player.x * scaleX) - 1, my + Math.round(state.player.y * scaleY) - 1, 5, 5);

    // Camera viewport outline
    const vx = mx + Math.round(state.cameraX * scaleX);
    const vy = my + Math.round(state.cameraY * scaleY);
    const vw = Math.min(mw, Math.round(WORLD_VIEW_W * scaleX));
    const vh = Math.min(mh, Math.round(WORLD_VIEW_H * scaleY));
    ctx.strokeStyle = 'rgba(255, 245, 200, 0.72)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(vx, vy, vw, vh);
  }

  private drawSpeakerPortraitHD(
    ctx: CanvasRenderingContext2D,
    speaker: DialogueSpeaker,
    x: number,
    y: number
  ): void {
    ctx.fillStyle = '#472515';
    ctx.fillRect(x, y, 108, 108);
    ctx.fillStyle = '#e8cf9d';
    ctx.fillRect(x + 4, y + 4, 100, 100);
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
  }

  private drawDialogueBoxHD(ctx: CanvasRenderingContext2D, state: GameState, t: number): void {
    const line = state.dialogueQueue[0];
    if (!line) return;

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
      drawPixelText(ctx, '▼ 按 空格 / 点击 继续', bx + bw - 26, by + bh - 28, UI_COLORS.inkWarm, 14, 'right', '');
    }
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

  private drawOverlaysHD(ctx: CanvasRenderingContext2D, state: GameState, t: number): void {
    if (state.mode === 'title') {
      // Minimalist Iconic Carved Title Plaque — ONLY "蛋蛋闯关记"!
      drawStardewPanel(ctx, 390, 22, 500, 92);
      ctx.drawImage(this.atlas.mushrooms.red.normal, 416, 46, 42, 42);
      ctx.drawImage(this.atlas.totem.normal, 822, 42, 44, 48);
      drawPixelText(ctx, '蛋 蛋 闯 关 记', 640, 44, '#6e2d14', 44, 'center', '#fae6b1');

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
          clueFound ? '✓ 已寻获小井线索' : lvl.hasBoss ? '含 6 线索石碑 · 三形态Boss' : '点击或按数字键选关',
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
        `▶ 出发：${ALL_LEVELS[state.selectedTitleLevel].shortName}`,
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

      // Creative Workshop Level Editor Button!
      drawStardewPanel(
        ctx,
        TITLE_EDITOR_BTN.x,
        TITLE_EDITOR_BTN.y,
        TITLE_EDITOR_BTN.w,
        TITLE_EDITOR_BTN.h,
        '#c2f0ff'
      );
      drawPixelText(
        ctx,
        '🎨 工坊',
        TITLE_EDITOR_BTN.x + TITLE_EDITOR_BTN.w / 2,
        TITLE_EDITOR_BTN.y + 15,
        '#194d6e',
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
      // Clickable Return to Homestead / Return to Editor buttons!
      drawStardewPanel(ctx, 390, 422, 236, 48, '#c8f2b6');
      drawPixelText(ctx, '🏡 返回星露农舍 [B]', 508, 437, '#245916', 16, 'center', '');
      this.interactiveButtons.push({ id: 'go_homestead', rect: { x: 390, y: 422, w: 236, h: 48 } });

      if (state.isCustomLevelTest) {
        drawStardewPanel(ctx, 654, 422, 236, 48, '#c2f0ff');
        drawPixelText(ctx, '🎨 返回创意工坊', 772, 437, '#194d6e', 16, 'center', '');
        this.interactiveButtons.push({ id: 'back_to_editor', rect: { x: 654, y: 422, w: 236, h: 48 } });
      } else {
        drawStardewPanel(ctx, 654, 422, 236, 48, '#ffe79c');
        drawPixelText(ctx, '▶ 继续闯关', 772, 437, '#5c2610', 16, 'center', '');
        this.interactiveButtons.push({ id: 'resume_game', rect: { x: 654, y: 422, w: 236, h: 48 } });
      }
      return;
    }

    if (state.mode === 'stage_clear') {
      ctx.fillStyle = 'rgba(22, 14, 8, 0.44)';
      ctx.fillRect(0, 0, HD_WIDTH, HD_HEIGHT);
      drawStardewPanel(ctx, 350, 198, 580, 266);
      drawPixelText(
        ctx,
        state.isCustomLevelTest ? '✦ 创意工坊自制关卡过关！ ✦' : '✦ 关 卡 通 关 ✦',
        640,
        222,
        '#3e7a24',
        28,
        'center',
        ''
      );
      drawPixelText(
        ctx,
        state.isCustomLevelTest
          ? '太棒了！你的自制关卡试玩成功！'
          : `已收集小井线索 (${state.player.clues.length}/${ALL_CLUE_IDS.length})，所有金币与进度已自动存档！`,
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
      drawPixelText(
        ctx,
        state.isCustomLevelTest ? '按 空格 返回关卡编辑器' : '按 空格 进入下一关 · 或按 [B] 回农舍强武器',
        640,
        366,
        '#8a441e',
        16,
        'center',
        ''
      );
      drawStardewPanel(ctx, 490, 404, 300, 44, '#c8f2b6');
      drawPixelText(ctx, '🏡 回星露农舍强化/换装 [B]', 640, 418, '#245916', 15, 'center', '');
      this.interactiveButtons.push({ id: 'go_homestead', rect: { x: 490, y: 404, w: 300, h: 44 } });
      return;
    }

    if (state.mode === 'victory') {
      ctx.fillStyle = 'rgba(28, 16, 8, 0.56)';
      ctx.fillRect(0, 0, HD_WIDTH, HD_HEIGHT);
      drawStardewPanel(ctx, 290, 136, 700, 412);
      drawPixelText(
        ctx,
        state.isBossRush ? '👑 六 王 连 战 制 霸 大 成 功 👑' : '★ 营 救 小 井 大 成 功 ★',
        640,
        162,
        '#b85b18',
        31,
        'center',
        '#fff2c2'
      );
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.atlas.dandan.eat.normal, 464, 224, 92, 78);
      ctx.drawImage(this.atlas.cat.loaf[0].normal, 592, 240, 96, 62);
      ctx.drawImage(this.atlas.xiaoJing.wave.normal, 712, 220, 84, 84);
      drawPixelText(
        ctx,
        state.isBossRush
          ? `耗时 ${state.bossRushTimer.toFixed(1)} 秒连续击溃全部 6 大风貌王者！${state.bossRushTookDamage ? '' : ' 👑 无伤金冠！'}`
          : '虽然小井还在滔滔不绝地唠叨，但他已经搬进星露农舍院子里开杂货摊啦！',
        640,
        326,
        UI_COLORS.inkDark,
        17,
        'center',
        ''
      );
      drawPixelText(
        ctx,
        `最终得分: ${state.player.score}   总金币: ${state.player.coins}   最高连击: ×${state.player.bestCombo}`,
        640,
        374,
        '#3f7a24',
        17,
        'center',
        ''
      );
      drawStardewPanel(ctx, 430, 444, 420, 56, '#c8f2b6');
      drawPixelText(ctx, '🏡 按 空格 / 点击 返回星露农舍（小井在等你！）', 640, 462, '#245916', 17, 'center', '');
      this.interactiveButtons.push({ id: 'go_homestead', rect: { x: 430, y: 444, w: 420, h: 56 } });
      return;
    }

    if (state.mode === 'gameover') {
      const hasLit = state.checkpoints.some((c) => c.lit);
      ctx.fillStyle = 'rgba(26, 10, 10, 0.58)';
      ctx.fillRect(0, 0, HD_WIDTH, HD_HEIGHT);
      drawStardewPanel(ctx, 330, 200, 620, 268);
      drawPixelText(ctx, '蛋蛋体力耗尽了...', 640, 226, '#b5322e', 30, 'center', '');
      drawPixelText(ctx, '小狸花 Jett 轻轻蹭了蹭蛋蛋，鼓励你再站起来！', 640, 282, UI_COLORS.inkDark, 18, 'center', '');
      if (hasLit) {
        drawPixelText(ctx, '▶ 按 空格 / Enter 从篝火复活点满血重生', 640, 340, '#3a7a22', 19, 'center', '');
        drawPixelText(ctx, '或按 [R] 从本关起点重新开始', 640, 390, UI_COLORS.inkWarm, 16, 'center', '');
      } else {
        drawPixelText(ctx, '小贴士：钻进秘密管道或开高台星露宝箱可拿新武器与黄金不死图腾！', 640, 340, UI_COLORS.inkWarm, 15, 'center', '');
        drawPixelText(ctx, '▶ 按 空格 / Enter 重新挑战本关', 640, 392, '#592914', 19, 'center', '');
      }
    }
  }
}
