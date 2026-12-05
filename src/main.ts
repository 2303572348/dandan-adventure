import {
  GameRenderer,
  TITLE_BOSSRUSH_BTN,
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
  pauseOnFocusLoss,
  startBossRush,
  startNewGame,
  startSelectedTitleLevel,
  stepGame,
} from './game/gameEngine';
import { handleHomesteadButton } from './game/homestead';
import {
  loadScreenShakeEnabled,
  persistScreenShakeEnabled,
  setStorageFailureHandler,
  type StorageFailure,
} from './game/saveSystem';
import { GameAudioEvents, HD_HEIGHT, HD_WIDTH, Rect } from './game/types';
import { InputManager } from './input/inputManager';
import { TouchControlsController } from './input/touchControls';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const controlsBar = document.getElementById('controls-bar');
const soundBtn = document.getElementById('sound-toggle') as HTMLButtonElement | null;
const fsBtn = document.getElementById('fullscreen-toggle') as HTMLButtonElement | null;
const mobileBtn = document.getElementById('mobile-toggle') as HTMLButtonElement | null;
const mobMuteBtn = document.getElementById('btn-mob-mute') as HTMLButtonElement | null;
const shakeButtons = [document.getElementById('shake-toggle'), document.getElementById('btn-mob-shake')];
const storageNotice = document.getElementById('storage-notice');

const STORAGE_MESSAGES: Record<StorageFailure, string> = {
  'save-read': '存档读取失败，请检查浏览器的存储权限。本次进度仅在当前页面有效。',
  'save-corrupt': '存档已损坏，原存档已保留。本次将从默认进度开始，且不会保存。',
  'save-write': '存档保存失败，将自动重试。请检查浏览器存储空间或隐私模式。',
  'save-conflict': '存档槽位已在别处更改，已保留槽位里的存档。本次进度仅在当前页面有效。',
  'save-invalid': '本次进度数据异常，已保留原存档。',
  'shake-write': '镜头震动设置保存失败，本次仍会生效。',
};
const lastStorageNotice = new Map<StorageFailure, number>();
let hideStorageNotice: ReturnType<typeof setTimeout> | undefined;

setStorageFailureHandler((failure) => {
  if (!storageNotice) return;
  const now = performance.now();
  if (now - (lastStorageNotice.get(failure) ?? -Infinity) < 12_000) return;
  lastStorageNotice.set(failure, now);
  clearTimeout(hideStorageNotice);
  storageNotice.textContent = STORAGE_MESSAGES[failure];
  hideStorageNotice = setTimeout(() => { storageNotice.textContent = ''; }, 7_000);
});

let currentDpr = 1;

function pointInRect(x: number, y: number, r: Rect): boolean {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

const input = new InputManager(canvas);
const sound = new SoundEngine();
const renderer = new GameRenderer();
renderer.screenShakeEnabled = loadScreenShakeEnabled();
const state = createTitleState();

function updateShakeButtons(): void {
  const enabled = renderer.screenShakeEnabled;
  for (const button of shakeButtons) {
    if (!button) continue;
    button.textContent = `镜头震动：${enabled ? '开' : '关'}`;
    button.setAttribute('aria-pressed', String(enabled));
  }
}

for (const button of shakeButtons) {
  button?.addEventListener('click', () => {
    renderer.screenShakeEnabled = !renderer.screenShakeEnabled;
    updateShakeButtons();
    persistScreenShakeEnabled(renderer.screenShakeEnabled);
  });
}
updateShakeButtons();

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

const touchControls = import.meta.env.VITE_ENABLE_MOBILE === 'true'
  ? new TouchControlsController(
      input,
      () => sound.unlock(),
      () => {
        sound.unlock();
        sound.toggleMute();
        updateSoundButtonLabel();
      },
      toggleFullscreen
    )
  : null;

function resetInputs(): void {
  touchControls?.resetInputs();
  input.clearInputs();
}

function handleFocusLoss(): void {
  resetInputs();
  pauseOnFocusLoss(state);
}

window.addEventListener('blur', handleFocusLoss);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) handleFocusLoss();
});

function fitCanvasSize(): void {
  const mobile = touchControls?.isEnabled() ?? false;
  const isPortrait = window.innerHeight > window.innerWidth;
  const padX = mobile ? (isPortrait ? 16 : 8) : 38;
  // The desktop toolbar wraps on small windows. Leave space for all its rows,
  // the frame, the shell padding and the gap between the frame and toolbar.
  const padY = mobile ? (isPortrait ? 250 : 10) : Math.max(68, (controlsBar?.offsetHeight ?? 0) + 46);
  const maxW = Math.max(mobile ? 300 : 1, window.innerWidth - padX);
  const maxH = Math.max(mobile ? 180 : 1, window.innerHeight - padY);
  const scale = Math.min(maxW / HD_WIDTH, maxH / HD_HEIGHT);
  const cssW = Math.round(HD_WIDTH * scale);
  const cssH = Math.round(HD_HEIGHT * scale);

  currentDpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  canvas.width = Math.round(HD_WIDTH * currentDpr);
  canvas.height = Math.round(HD_HEIGHT * currentDpr);
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
}

window.addEventListener('resize', fitCanvasSize);
window.addEventListener('orientationchange', () => window.setTimeout(fitCanvasSize, 120));
document.addEventListener('fullscreenchange', () => {
  fitCanvasSize();
  if (fsBtn) {
    fsBtn.textContent = document.fullscreenElement ? '⛶ 退出全屏' : '⛶ 全屏';
  }
});

const unlockAudio = () => sound.unlock();
window.addEventListener('keydown', unlockAudio, { once: true });
window.addEventListener('pointerdown', unlockAudio, { once: true });

soundBtn?.addEventListener('click', () => {
  sound.unlock();
  sound.toggleMute();
  updateSoundButtonLabel();
});

if (mobileBtn && touchControls) {
  mobileBtn.hidden = false;
  mobileBtn.addEventListener('click', () => {
    touchControls.toggleManual();
    fitCanvasSize();
  });
}

fsBtn?.addEventListener('click', toggleFullscreen);
fitCanvasSize();
void document.fonts?.ready.then(fitCanvasSize);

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

  // Mobile tap anywhere to close Journal smoothly!
  if (click && state.journalOpen) {
    state.journalOpen = false;
    snapshot.confirmPressed = false;
    snapshot.attackPressed = false;
  }

  // Click / Tap handling for dynamic HD UI buttons
  let consumedByUi = false;
  if (click) {
    // Clicking the canvas to refocus must not dismiss the pause screen.
    if (state.mode === 'paused') snapshot.confirmPressed = false;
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
        snapshot.homesteadPressed = true;
      } else if (btn.id === 'resume_game' || btn.id === 'confirm_transition') {
        snapshot.confirmPressed = true;
      } else if (btn.id === 'restart_stage') {
        snapshot.restartPressed = true;
      } else if (state.homesteadModal !== null) {
        const res = handleHomesteadButton(state, btn.id, uiAudio);
        if (res.type === 'launch_stage') {
          const fresh = startNewGame(res.stageIndex, true, extractProgress(state));
          Object.assign(state, fresh);
          uiAudio.jump = true;
        } else if (res.type === 'start_boss_rush') {
          const fresh = startBossRush(extractProgress(state), uiAudio);
          Object.assign(state, fresh);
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
      const fresh = startSelectedTitleLevel(state);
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
    }
  } else if (state.mode === 'title' && snapshot.selectLevelIndex !== null) {
    if (snapshot.selectLevelIndex !== state.selectedTitleLevel) {
      const carry = extractProgress(state);
      const preview = createGameState(snapshot.selectLevelIndex, 'title', carry, false);
      Object.assign(state, preview);
    }
  }

  const returningFromDefeat = state.mode === 'gameover' && snapshot.homesteadPressed;
  const audioEvents = stepGame(state, snapshot, dt);
  if (returningFromDefeat) resetInputs();
  sound.playEvents({ ...uiAudio, ...audioEvents });

  // Sync mobile multi-touch virtual gamepad visibility & Bond Ultimate pulse glow!
  touchControls?.syncWithState(state);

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
  renderer.render(ctx, state, touchControls?.isEnabled() ?? false);
  ctx.restore();

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
