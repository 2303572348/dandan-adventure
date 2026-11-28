import {
  EDITOR_VISIBLE_COLS,
  screenToEditorTile,
} from './art/editorRenderer';
import {
  GameRenderer,
  TITLE_BOSSRUSH_BTN,
  TITLE_EDITOR_BTN,
  TITLE_HOMESTEAD_BTN,
  TITLE_LEVEL_CARDS,
  TITLE_START_BTN,
} from './art/renderer';
import { SoundEngine } from './audio/soundEngine';
import { applyBlessingChoice } from './game/blessings';
import { isBossKind } from './game/combat';
import {
  createGameState,
  createTitleState,
  enterHomestead,
  extractProgress,
  startBossRush,
  startCustomLevel,
  startNewGame,
  stepGame,
} from './game/gameEngine';
import { handleHomesteadButton } from './game/homestead';
import {
  cloneCustomLevel,
  createBlankCustomLevel,
  createEditorState,
  createSampleBossBrawlLevel,
  createSamplePogoLevel,
  decodeLevelShareCode,
  EditorBrush,
  encodeLevelShareCode,
  eraseAtTile,
  paintAtTile,
} from './game/levelEditor';
import { persistSaveData } from './game/saveSystem';
import { BiomeId, GameAudioEvents, HD_HEIGHT, HD_WIDTH, Rect } from './game/types';
import { InputManager } from './input/inputManager';
import { TouchControlsController } from './input/touchControls';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const soundBtn = document.getElementById('sound-toggle') as HTMLButtonElement | null;
const fsBtn = document.getElementById('fullscreen-toggle') as HTMLButtonElement | null;
const mobileBtn = document.getElementById('mobile-toggle') as HTMLButtonElement | null;
const mobMuteBtn = document.getElementById('btn-mob-mute') as HTMLButtonElement | null;

let currentDpr = 1;

function pointInRect(x: number, y: number, r: Rect): boolean {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

const input = new InputManager(canvas);
const sound = new SoundEngine();
const renderer = new GameRenderer();
const state = createTitleState();
const editorState = createEditorState(state.saveData.customLevels[0] ?? null);

function updateSoundButtonLabel(): void {
  const muted = sound.isMuted();
  if (soundBtn) {
    soundBtn.textContent = muted ? '♪ 音乐: 关 (M)' : '♪ 音乐: 开 (M)';
    soundBtn.classList.toggle('muted', muted);
  }
  if (mobMuteBtn) {
    mobMuteBtn.textContent = muted ? '🔇' : '♪';
  }
}

function toggleFullscreen(): void {
  if (!document.fullscreenElement) {
    void document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    void document.exitFullscreen?.().catch(() => {});
  }
}

const touchControls = new TouchControlsController(
  input,
  () => sound.unlock(),
  () => {
    sound.unlock();
    sound.toggleMute();
    updateSoundButtonLabel();
  },
  toggleFullscreen
);

function fitCanvasSize(): void {
  const mobile = touchControls.isEnabled();
  const isPortrait = window.innerHeight > window.innerWidth;
  const padX = mobile ? (isPortrait ? 16 : 8) : 28;
  const padY = mobile ? (isPortrait ? 250 : 10) : 68;
  const maxW = Math.max(300, window.innerWidth - padX);
  const maxH = Math.max(180, window.innerHeight - padY);
  const scale = Math.min(maxW / HD_WIDTH, maxH / HD_HEIGHT);
  const cssW = Math.round(HD_WIDTH * scale);
  const cssH = Math.round(HD_HEIGHT * scale);

  currentDpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  canvas.width = Math.round(HD_WIDTH * currentDpr);
  canvas.height = Math.round(HD_HEIGHT * currentDpr);
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
}

fitCanvasSize();
window.addEventListener('resize', fitCanvasSize);
window.addEventListener('orientationchange', () => window.setTimeout(fitCanvasSize, 120));
document.addEventListener('fullscreenchange', () => {
  fitCanvasSize();
  if (fsBtn) {
    fsBtn.textContent = document.fullscreenElement ? '⛶ 退出全屏' : '⛶ 全屏';
  }
});

// Unified Pointer Events for Drag-Painting in Creative Workshop Level Editor (Mouse + Touch Finger!)
let editorPointerDown: 'none' | 'paint' | 'erase' = 'none';
let editorActivePointerId: number | null = null;

function canvasEventToHD(e: PointerEvent): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * HD_WIDTH,
    y: ((e.clientY - rect.top) / rect.height) * HD_HEIGHT,
  };
}

canvas.addEventListener('pointerdown', (e) => {
  sound.unlock();
  if (state.mode !== 'editor') return;
  const pt = canvasEventToHD(e);
  const cell = screenToEditorTile(pt.x, pt.y, editorState);
  if (!cell) return;
  editorActivePointerId = e.pointerId;
  canvas.setPointerCapture?.(e.pointerId);
  if (e.button === 2) {
    editorPointerDown = 'erase';
    eraseAtTile(editorState, cell.tx, cell.ty);
  } else {
    editorPointerDown = 'paint';
    paintAtTile(editorState, cell.tx, cell.ty);
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (state.mode !== 'editor' || editorPointerDown === 'none') return;
  if (editorActivePointerId !== null && e.pointerId !== editorActivePointerId) return;
  const pt = canvasEventToHD(e);
  const cell = screenToEditorTile(pt.x, pt.y, editorState);
  if (!cell) return;
  if (editorPointerDown === 'erase') {
    eraseAtTile(editorState, cell.tx, cell.ty);
  } else if (
    ['erase', 'ground', 'brick', 'wood', 'mushroom_plat', 'water', 'lava'].includes(
      editorState.brush
    )
  ) {
    paintAtTile(editorState, cell.tx, cell.ty);
  }
});

const stopEditorPointer = () => {
  editorPointerDown = 'none';
  editorActivePointerId = null;
};
window.addEventListener('pointerup', stopEditorPointer);
window.addEventListener('pointercancel', stopEditorPointer);

const unlockAudio = () => sound.unlock();
window.addEventListener('keydown', unlockAudio, { once: true });
window.addEventListener('pointerdown', unlockAudio, { once: true });

soundBtn?.addEventListener('click', () => {
  sound.unlock();
  sound.toggleMute();
  updateSoundButtonLabel();
});

mobileBtn?.addEventListener('click', () => {
  touchControls.toggleManual();
  fitCanvasSize();
});

fsBtn?.addEventListener('click', toggleFullscreen);

function handleEditorButton(btnId: string, audio: GameAudioEvents): void {
  if (btnId.startsWith('ed_biome:')) {
    editorState.data.biome = btnId.slice('ed_biome:'.length) as BiomeId;
    audio.switchWeapon = true;
    return;
  }
  if (btnId.startsWith('ed_brush:')) {
    editorState.brush = btnId.slice('ed_brush:'.length) as EditorBrush;
    editorState.pendingPipeStart = null;
    audio.switchWeapon = true;
    return;
  }
  if (btnId === 'ed_scroll_left') {
    editorState.scrollTileX = Math.max(0, editorState.scrollTileX - 10);
    return;
  }
  if (btnId === 'ed_scroll_right') {
    editorState.scrollTileX = Math.min(
      Math.max(0, editorState.data.widthTiles - EDITOR_VISIBLE_COLS),
      editorState.scrollTileX + 10
    );
    return;
  }
  if (btnId === 'ed_sample1') {
    editorState.data = createSamplePogoLevel();
    editorState.scrollTileX = 0;
    editorState.statusMessage = '已加载官方范例：马里奥下劈试炼！点「▶ 一键试玩」体验！';
    audio.switchWeapon = true;
    return;
  }
  if (btnId === 'ed_sample2') {
    editorState.data = createSampleBossBrawlLevel();
    editorState.scrollTileX = 0;
    editorState.statusMessage = '已加载官方范例：火山双王大乱斗！';
    audio.switchWeapon = true;
    return;
  }
  if (btnId === 'ed_clear') {
    editorState.data = createBlankCustomLevel('空白新冒险', editorState.data.biome);
    editorState.scrollTileX = 0;
    editorState.statusMessage = '已重置为空白平地画布！';
    audio.crateBreak = true;
    return;
  }
  if (btnId.startsWith('ed_save:')) {
    const slot = Number(btnId.slice('ed_save:'.length));
    if (slot >= 0 && slot < 3) {
      state.saveData.customLevels[slot] = cloneCustomLevel(editorState.data);
      persistSaveData(state.saveData);
      editorState.statusMessage = `✦ 已成功保存到工坊本地槽位 #${slot + 1}！ ✦`;
      audio.coinSpend = true;
    }
    return;
  }
  if (btnId.startsWith('ed_load:')) {
    const slot = Number(btnId.slice('ed_load:'.length));
    const saved = state.saveData.customLevels[slot];
    if (saved) {
      editorState.data = cloneCustomLevel(saved);
      editorState.scrollTileX = 0;
      editorState.statusMessage = `✦ 已读取工坊槽位 #${slot + 1}：${saved.name}`;
      audio.switchWeapon = true;
    } else {
      editorState.statusMessage = `槽位 #${slot + 1} 还是空的哦！`;
    }
    return;
  }
  if (btnId === 'ed_export') {
    const code = encodeLevelShareCode(editorState.data);
    void navigator.clipboard?.writeText(code).catch(() => {});
    window.prompt('复制下面的《蛋蛋闯关记》关卡分享码发给朋友吧（已尝试自动复制）:', code);
    editorState.statusMessage = '✦ 关卡分享码已生成！发给朋友点「📥 导入码」就能玩！';
    audio.coinSpend = true;
    return;
  }
  if (btnId === 'ed_import') {
    const raw = window.prompt('请粘贴朋友发来的 DDLV5:... 关卡分享码：');
    if (raw) {
      const decoded = decodeLevelShareCode(raw);
      if (decoded) {
        editorState.data = decoded;
        editorState.scrollTileX = 0;
        editorState.statusMessage = `✦ 成功导入关卡：${decoded.name}！点击「▶ 一键试玩」！`;
        audio.achievement = true;
      } else {
        editorState.statusMessage = '分享码格式无效，请检查是否复制完整！';
      }
    }
    return;
  }
  if (btnId === 'ed_play') {
    const fresh = startCustomLevel(cloneCustomLevel(editorState.data), extractProgress(state));
    Object.assign(state, fresh);
    audio.jump = true;
    return;
  }
  if (btnId === 'ed_exit') {
    const fresh = enterHomestead(extractProgress(state));
    Object.assign(state, fresh);
    audio.jump = true;
  }
}

let lastTime = performance.now();

function frame(now: number): void {
  const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;

  if (input.consumeMuteToggle()) {
    sound.unlock();
    sound.toggleMute();
    updateSoundButtonLabel();
  }

  const click = input.consumeClick();
  const snapshot = input.poll();
  const uiAudio: GameAudioEvents = {};

  // Keyboard smooth pan inside Level Editor
  if (state.mode === 'editor') {
    const maxScroll = Math.max(0, editorState.data.widthTiles - EDITOR_VISIBLE_COLS);
    if (snapshot.left) editorState.scrollTileX = Math.max(0, editorState.scrollTileX - 1);
    if (snapshot.right) editorState.scrollTileX = Math.min(maxScroll, editorState.scrollTileX + 1);
  }

  // Mobile tap anywhere to close Journal smoothly!
  if (click && state.journalOpen) {
    state.journalOpen = false;
    snapshot.confirmPressed = false;
    snapshot.attackPressed = false;
  }

  // Click / Tap handling for dynamic HD UI buttons
  let consumedByUi = false;
  if (click) {
    for (let i = renderer.interactiveButtons.length - 1; i >= 0; i--) {
      const btn = renderer.interactiveButtons[i];
      if (!pointInRect(click.x, click.y, btn.rect)) continue;

      consumedByUi = true;
      snapshot.confirmPressed = false;
      snapshot.attackPressed = false;

      if (btn.id.startsWith('blessing:')) {
        const idx = Number(btn.id.slice('blessing:'.length));
        applyBlessingChoice(state, idx, uiAudio);
      } else if (btn.id === 'go_homestead') {
        const fresh = enterHomestead(extractProgress(state));
        Object.assign(state, fresh);
        uiAudio.jump = true;
      } else if (btn.id === 'back_to_editor') {
        state.mode = 'editor';
        uiAudio.switchWeapon = true;
      } else if (btn.id === 'resume_game') {
        state.mode = 'playing';
      } else if (btn.id === 'confirm_transition') {
        snapshot.confirmPressed = true;
      } else if (btn.id === 'restart_stage') {
        snapshot.restartPressed = true;
      } else if (state.mode === 'editor') {
        handleEditorButton(btn.id, uiAudio);
      } else if (state.homesteadModal !== null) {
        const res = handleHomesteadButton(state, btn.id, uiAudio);
        if (res.type === 'launch_stage') {
          const fresh = startNewGame(res.stageIndex, true, extractProgress(state));
          Object.assign(state, fresh);
          uiAudio.jump = true;
        } else if (res.type === 'start_boss_rush') {
          const fresh = startBossRush(extractProgress(state), uiAudio);
          Object.assign(state, fresh);
        } else if (res.type === 'open_editor') {
          state.mode = 'editor';
          uiAudio.switchWeapon = true;
        }
      }
      break;
    }
  }

  // Clickable / Tappable Title Screen Stage Cards & Mode Buttons!
  if (!consumedByUi && state.mode === 'title' && click) {
    let clickedCard = false;
    for (let i = 0; i < TITLE_LEVEL_CARDS.length; i++) {
      if (pointInRect(click.x, click.y, TITLE_LEVEL_CARDS[i])) {
        const carry = extractProgress(state);
        const preview = createGameState(i, 'title', carry, false);
        Object.assign(state, preview);
        snapshot.confirmPressed = false;
        snapshot.attackPressed = false;
        clickedCard = true;
        break;
      }
    }
    if (!clickedCard && pointInRect(click.x, click.y, TITLE_START_BTN)) {
      const carry = extractProgress(state);
      const fresh = startNewGame(state.selectedTitleLevel, true, carry);
      Object.assign(state, fresh);
      snapshot.confirmPressed = false;
      snapshot.attackPressed = false;
      uiAudio.jump = true;
    } else if (!clickedCard && pointInRect(click.x, click.y, TITLE_HOMESTEAD_BTN)) {
      const fresh = enterHomestead(extractProgress(state));
      Object.assign(state, fresh);
      snapshot.confirmPressed = false;
      snapshot.attackPressed = false;
      uiAudio.jump = true;
    } else if (!clickedCard && pointInRect(click.x, click.y, TITLE_BOSSRUSH_BTN)) {
      const fresh = startBossRush(extractProgress(state), uiAudio);
      Object.assign(state, fresh);
      snapshot.confirmPressed = false;
      snapshot.attackPressed = false;
    } else if (!clickedCard && pointInRect(click.x, click.y, TITLE_EDITOR_BTN)) {
      state.mode = 'editor';
      snapshot.confirmPressed = false;
      snapshot.attackPressed = false;
      uiAudio.switchWeapon = true;
    }
  } else if (state.mode === 'title' && snapshot.selectLevelIndex !== null) {
    if (snapshot.selectLevelIndex !== state.selectedTitleLevel) {
      const carry = extractProgress(state);
      const preview = createGameState(snapshot.selectLevelIndex, 'title', carry, false);
      Object.assign(state, preview);
    }
  }

  const audioEvents = stepGame(state, snapshot, dt);
  sound.playEvents({ ...uiAudio, ...audioEvents });

  // Sync mobile multi-touch virtual gamepad visibility & Bond Ultimate pulse glow!
  touchControls.syncWithState(state);

  const activeBoss = state.enemies.find(
    (e) => e.alive && isBossKind(e.kind)
  );
  const bossPhase: 0 | 1 | 2 | 3 =
    state.bossTriggered && activeBoss ? activeBoss.phase : 0;
  sound.updateBgm(
    dt,
    state.level.biome,
    state.mode,
    bossPhase,
    state.isHomestead,
    state.saveData.jukeboxTrack
  );

  ctx.save();
  ctx.setTransform(currentDpr, 0, 0, currentDpr, 0, 0);
  renderer.render(ctx, state, editorState, touchControls.isEnabled());
  ctx.restore();

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
