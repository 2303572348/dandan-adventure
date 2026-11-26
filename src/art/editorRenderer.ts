import { EDITOR_BRUSHES, EditorState } from '../game/levelEditor';
import { BiomeId, HD_HEIGHT, HD_WIDTH, SaveData, TileType } from '../game/types';
import { drawBiomeBackground } from './biomeArt';
import { UIButton } from './homesteadOverlays';
import { BIOME_PALETTES, UI_COLORS } from './palette';
import { drawPixelText, drawStardewPanel } from './pixelRenderer';

// Layout constants shared between rendering & click/paint mapping!
export const EDITOR_GRID_X = 248;
export const EDITOR_GRID_Y = 82;
export const EDITOR_CELL = 24;
export const EDITOR_VISIBLE_COLS = 42; // 42 * 24 = 1008px wide!
export const EDITOR_VISIBLE_ROWS = 22; // 22 * 24 = 528px tall!

const BIOME_LIST: Array<{ id: BiomeId; label: string }> = [
  { id: 'farm', label: '农场' },
  { id: 'dock', label: '码头' },
  { id: 'forest', label: '蘑菇林' },
  { id: 'mine', label: '矿洞' },
  { id: 'volcano', label: '火山' },
  { id: 'ruins', label: '遗迹' },
];

export function screenToEditorTile(
  sx: number,
  sy: number,
  editor: EditorState
): { tx: number; ty: number } | null {
  const gx = sx - EDITOR_GRID_X;
  const gy = sy - EDITOR_GRID_Y;
  if (
    gx < 0 ||
    gy < 0 ||
    gx >= EDITOR_VISIBLE_COLS * EDITOR_CELL ||
    gy >= EDITOR_VISIBLE_ROWS * EDITOR_CELL
  ) {
    return null;
  }
  const tx = editor.scrollTileX + Math.floor(gx / EDITOR_CELL);
  const ty = Math.floor(gy / EDITOR_CELL);
  if (tx < 0 || tx >= editor.data.widthTiles || ty < 0 || ty >= editor.data.heightTiles) {
    return null;
  }
  return { tx, ty };
}

function editorBtn(
  ctx: CanvasRenderingContext2D,
  buttons: UIButton[],
  id: string,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  bg = '#ebd29d',
  fg = UI_COLORS.inkDark,
  size = 13
): void {
  drawStardewPanel(ctx, x, y, w, h, bg);
  drawPixelText(ctx, label, x + w / 2, y + Math.round((h - size) / 2) - 1, fg, size, 'center', '');
  buttons.push({ id, rect: { x, y, w, h } });
}

export function renderLevelEditorHD(
  ctx: CanvasRenderingContext2D,
  editor: EditorState,
  save: SaveData,
  t: number,
  buttons: UIButton[]
): void {
  const data = editor.data;
  const palette = BIOME_PALETTES[data.biome];

  // Warm wooden editor backdrop
  ctx.fillStyle = '#2b1b12';
  ctx.fillRect(0, 0, HD_WIDTH, HD_HEIGHT);

  // =============================================
  // 1. TOP TOOLBAR (Actions & Biome Switcher)
  // =============================================
  drawStardewPanel(ctx, 10, 8, HD_WIDTH - 20, 66, '#f6e4bc');
  drawPixelText(ctx, '🎨 创意工坊', 26, 20, '#7a2f15', 20, 'left', '');
  drawPixelText(ctx, data.name, 26, 44, UI_COLORS.inkWarm, 12, 'left', '');

  // Biome quick pills
  BIOME_LIST.forEach((b, i) => {
    const active = data.biome === b.id;
    editorBtn(
      ctx,
      buttons,
      `ed_biome:${b.id}`,
      188 + i * 62,
      20,
      58,
      36,
      b.label,
      active ? '#ffe478' : '#e6cfa0',
      active ? '#8a2b10' : UI_COLORS.inkDark,
      12
    );
  });

  // Playtest, Save/Load, Share Code, Home!
  editorBtn(ctx, buttons, 'ed_play', 572, 18, 118, 40, '▶ 一键试玩', '#9ef07f', '#1d4d14', 15);
  editorBtn(ctx, buttons, 'ed_sample1', 698, 20, 86, 36, '范例:下劈', '#dcefff', '#1d496e', 12);
  editorBtn(ctx, buttons, 'ed_sample2', 788, 20, 86, 36, '范例:双王', '#ffe0cc', '#782814', 12);
  editorBtn(ctx, buttons, 'ed_clear', 878, 20, 66, 36, '清空', '#f2b8b5', '#6e1c1c', 12);
  editorBtn(ctx, buttons, 'ed_export', 950, 20, 92, 36, '📋 导出码', '#fff0b3', '#6e3d10', 12);
  editorBtn(ctx, buttons, 'ed_import', 1046, 20, 92, 36, '📥 导入码', '#e0d6ff', '#3a226e', 12);
  editorBtn(ctx, buttons, 'ed_exit', 1144, 18, 116, 40, '🏡 回农舍', '#f0c98d', '#5c2610', 14);

  // =============================================
  // 2. LEFT BRUSH PALETTE (24 Brushes + 3 Local Save Slots)
  // =============================================
  drawStardewPanel(ctx, 10, 80, 228, 630, '#f4e0b5');
  drawPixelText(ctx, '🖌️ 像素画笔工具栏', 124, 92, '#7a2f15', 15, 'center', '');

  EDITOR_BRUSHES.forEach((b, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const bx = 20 + col * 106;
    const by = 118 + row * 35;
    const selected = editor.brush === b.id;

    ctx.fillStyle = selected ? '#d97816' : '#63371c';
    ctx.fillRect(bx, by, 100, 30);
    ctx.fillStyle = selected ? '#fff3a8' : '#f7ead0';
    ctx.fillRect(bx + 2, by + 2, 96, 26);
    // Color swatch square
    ctx.fillStyle = b.color;
    ctx.fillRect(bx + 6, by + 7, 14, 16);
    drawPixelText(
      ctx,
      b.label,
      bx + 25,
      by + 8,
      selected ? '#8a2b10' : UI_COLORS.inkDark,
      12,
      'left',
      ''
    );
    buttons.push({ id: `ed_brush:${b.id}`, rect: { x: bx, y: by, w: 100, h: 30 } });
  });

  // 3 Local Save / Load Workshop Slots at bottom of left panel
  drawPixelText(ctx, '💾 本地工坊存档槽', 124, 546, '#7a2f15', 13, 'center', '');
  for (let slot = 0; slot < 3; slot++) {
    const sy = 568 + slot * 42;
    const hasSaved = Boolean(save.customLevels[slot]);
    editorBtn(ctx, buttons, `ed_save:${slot}`, 20, sy, 98, 34, `存槽 ${slot + 1}`, '#ffe48f', '#6b2c10', 12);
    editorBtn(
      ctx,
      buttons,
      `ed_load:${slot}`,
      124,
      sy,
      100,
      34,
      hasSaved ? `读取槽 ${slot + 1}` : `(空槽 ${slot + 1})`,
      hasSaved ? '#c8f2b6' : '#d6c39c',
      hasSaved ? '#235916' : '#7a6854',
      12
    );
  }

  // =============================================
  // 3. MAIN INTERACTIVE GRID CANVAS (42 x 22 tiles)
  // =============================================
  const gridW = EDITOR_VISIBLE_COLS * EDITOR_CELL;
  const gridH = EDITOR_VISIBLE_ROWS * EDITOR_CELL;

  ctx.save();
  ctx.beginPath();
  ctx.rect(EDITOR_GRID_X, EDITOR_GRID_Y, gridW, gridH);
  ctx.clip();

  // Render authentic biome sky backdrop inside the editor viewport!
  ctx.save();
  ctx.translate(EDITOR_GRID_X, EDITOR_GRID_Y);
  ctx.scale(gridW / 427, gridH / 240);
  drawBiomeBackground(ctx, data.biome, palette, editor.scrollTileX * 16, t);
  ctx.restore();

  // Draw tiles
  for (let row = 0; row < EDITOR_VISIBLE_ROWS; row++) {
    for (let col = 0; col < EDITOR_VISIBLE_COLS; col++) {
      const tx = editor.scrollTileX + col;
      if (tx >= data.widthTiles) continue;
      const tile = data.tiles[row][tx] as TileType;
      const px = EDITOR_GRID_X + col * EDITOR_CELL;
      const py = EDITOR_GRID_Y + row * EDITOR_CELL;

      if (tile === TileType.Ground) {
        ctx.fillStyle = palette.dirtMid;
        ctx.fillRect(px, py, EDITOR_CELL, EDITOR_CELL);
        if (row === 0 || data.tiles[row - 1][tx] === TileType.Air) {
          ctx.fillStyle = palette.grassTop;
          ctx.fillRect(px, py, EDITOR_CELL, 6);
        }
      } else if (tile === TileType.Brick) {
        ctx.fillStyle = palette.brickMid;
        ctx.fillRect(px, py, EDITOR_CELL, EDITOR_CELL);
        ctx.strokeStyle = palette.brickDark;
        ctx.strokeRect(px + 1, py + 1, EDITOR_CELL - 2, EDITOR_CELL - 2);
      } else if (tile === TileType.OneWayWood) {
        ctx.fillStyle = '#c88340';
        ctx.fillRect(px, py, EDITOR_CELL, 10);
        ctx.fillStyle = '#5c2e12';
        ctx.fillRect(px, py + 8, EDITOR_CELL, 3);
      } else if (tile === TileType.OneWayMushroom) {
        ctx.fillStyle = '#8b68d4';
        ctx.fillRect(px, py, EDITOR_CELL, 11);
        ctx.fillStyle = '#8ef7ff';
        ctx.fillRect(px + 5, py + 3, 5, 4);
      } else if (tile === TileType.Water) {
        ctx.fillStyle = 'rgba(72, 186, 232, 0.78)';
        ctx.fillRect(px, py, EDITOR_CELL, EDITOR_CELL);
      } else if (tile === TileType.Lava) {
        ctx.fillStyle = 'rgba(255, 102, 26, 0.85)';
        ctx.fillRect(px, py, EDITOR_CELL, EDITOR_CELL);
      }
    }
  }

  // Subtle pixel grid overlay
  ctx.strokeStyle = 'rgba(255, 248, 224, 0.14)';
  ctx.lineWidth = 1;
  for (let c = 0; c <= EDITOR_VISIBLE_COLS; c++) {
    const x = EDITOR_GRID_X + c * EDITOR_CELL;
    ctx.beginPath();
    ctx.moveTo(x, EDITOR_GRID_Y);
    ctx.lineTo(x, EDITOR_GRID_Y + gridH);
    ctx.stroke();
  }
  for (let r = 0; r <= EDITOR_VISIBLE_ROWS; r++) {
    const y = EDITOR_GRID_Y + r * EDITOR_CELL;
    ctx.beginPath();
    ctx.moveTo(EDITOR_GRID_X, y);
    ctx.lineTo(EDITOR_GRID_X + gridW, y);
    ctx.stroke();
  }

  const drawMarker = (tx: number, ty: number, bg: string, tag: string) => {
    const col = tx - editor.scrollTileX;
    if (col < -1 || col > EDITOR_VISIBLE_COLS) return;
    const px = EDITOR_GRID_X + col * EDITOR_CELL;
    const py = EDITOR_GRID_Y + ty * EDITOR_CELL;
    ctx.fillStyle = '#29150c';
    ctx.fillRect(px + 1, py + 1, EDITOR_CELL - 2, EDITOR_CELL - 2);
    ctx.fillStyle = bg;
    ctx.fillRect(px + 3, py + 3, EDITOR_CELL - 6, EDITOR_CELL - 6);
    drawPixelText(ctx, tag, px + EDITOR_CELL / 2, py + 5, '#29150c', 11, 'center', '#fff8dc');
  };

  drawMarker(data.spawnTile.x, data.spawnTile.y, '#fff3a3', '生');
  drawMarker(data.goalTile.x, data.goalTile.y, '#ffe14d', '终');
  data.checkpoints.forEach((c) => drawMarker(c.x, c.y, '#ff9d2e', '火'));
  data.pipes.forEach((p, idx) => {
    drawMarker(p.tx1, p.ty1 - 1, '#4ec447', `管${idx + 1}`);
    drawMarker(p.tx2, p.ty2 - 1, '#7cf76a', `出${idx + 1}`);
  });
  if (editor.pendingPipeStart) {
    drawMarker(editor.pendingPipeStart.x, editor.pendingPipeStart.y - 1, '#b8ffa6', '待');
  }
  data.spikePipes.forEach((s) => drawMarker(s.tx, s.ty, '#e04850', '刺'));
  data.chests.forEach((c) => drawMarker(c.tx, c.ty, '#e6a832', '箱'));
  data.weaponPedestals.forEach((w) => drawMarker(w.tx, w.ty, '#7ef2ff', '武'));
  data.mushrooms.forEach((m) =>
    drawMarker(
      m.tx,
      m.ty,
      m.kind === 'red' ? '#e34848' : m.kind === 'glow' ? '#68e2ff' : '#ffd84d',
      '菇'
    )
  );
  data.enemies.forEach((e) =>
    drawMarker(
      e.tx,
      e.ty,
      e.kind.startsWith('boss_') ? '#ff5978' : '#a8eb65',
      e.kind.startsWith('boss_') ? '王' : '怪'
    )
  );

  ctx.restore();

  // Grid wooden border
  ctx.strokeStyle = '#6c3816';
  ctx.lineWidth = 3;
  ctx.strokeRect(EDITOR_GRID_X - 1, EDITOR_GRID_Y - 1, gridW + 2, gridH + 2);

  // =============================================
  // 4. BOTTOM SCROLL & STATUS BAR
  // =============================================
  drawStardewPanel(ctx, 248, 620, 1012, 90, '#f4e0b5');
  editorBtn(ctx, buttons, 'ed_scroll_left', 262, 636, 92, 42, '◀ 向左滚', '#ffe58f', '#5c2410', 13);
  editorBtn(ctx, buttons, 'ed_scroll_right', 362, 636, 92, 42, '向右滚 ▶', '#ffe58f', '#5c2410', 13);

  drawPixelText(
    ctx,
    `当前视野列：${editor.scrollTileX + 1} ~ ${editor.scrollTileX + EDITOR_VISIBLE_COLS} / ${data.widthTiles} 格`,
    474,
    636,
    '#7a2f15',
    15,
    'left',
    ''
  );
  drawPixelText(
    ctx,
    editor.statusMessage,
    474,
    666,
    '#2d6e1d',
    14,
    'left',
    ''
  );
}
