import { GameRenderer } from './art/renderer';
import { SoundEngine } from './audio/soundEngine';
import { applyBlessingChoice } from './game/blessings';
import { isBossKind } from './game/combat';
import {
  createTitleState, enterHomestead, extractProgress, pauseOnFocusLoss, startBossPractice,
  startBossRush, startNewGame, startSelectedTitleLevel, startTimeTrial, stepGame,
} from './game/gameEngine';
import { handleHomesteadButton } from './game/homestead';
import { loadScreenShakeEnabled, persistScreenShakeEnabled, setStorageFailureHandler, type StorageFailure } from './game/saveSystem';
import { GameAudioEvents, HD_HEIGHT, HD_WIDTH, type GameState, type InputSnapshot } from './game/types';
import { InputManager } from './input/inputManager';
import { TouchControlsController } from './input/touchControls';
import { GameMenu } from './ui/menu';
import { StoryLayer } from './ui/storyLayer';
import { readPreferences, savePreferences } from './ui/preferences';
import { SimulationClock } from './game/simulationClock';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d', { alpha: false })!;
const mobMuteBtn = document.getElementById('btn-mob-mute');
const shakeButtons = [document.getElementById('shake-toggle'), document.getElementById('btn-mob-shake')];
const storageNotice = document.getElementById('storage-notice');
const pauseButton = document.getElementById('pause-toggle');
const menuElement = document.getElementById('game-menu');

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
function notice(message: string): void {
  if (!storageNotice) return;
  clearTimeout(hideStorageNotice);
  storageNotice.textContent = message;
  hideStorageNotice = setTimeout(() => { storageNotice.textContent = ''; }, 7_000);
}
setStorageFailureHandler((failure) => {
  const now = performance.now();
  if (now - (lastStorageNotice.get(failure) ?? -Infinity) < 12_000) return;
  lastStorageNotice.set(failure, now);
  notice(STORAGE_MESSAGES[failure]);
});

const input = new InputManager(canvas);
const sound = new SoundEngine();
const renderer = new GameRenderer();
const prefs = readPreferences();
const simulation = new SimulationClock();
renderer.screenShakeEnabled = loadScreenShakeEnabled();
renderer.nativeMenu = !!menuElement;
const state = createTitleState();
const storyElement = document.getElementById('story-layer');
const story = storyElement ? new StoryLayer(storyElement, state, input, (confirm) => sound.uiTick(confirm)) : null;
let currentDpr = 1;
let menu: GameMenu | undefined;
let dirty = true;

function updateShakeButtons(): void {
  const enabled = renderer.screenShakeEnabled;
  for (const button of shakeButtons) {
    if (!button) continue;
    button.textContent = `镜头震动：${enabled ? '开' : '关'}`;
    button.setAttribute('aria-pressed', String(enabled));
  }
}
function toggleShake(): void {
  renderer.screenShakeEnabled = !renderer.screenShakeEnabled;
  updateShakeButtons();
  persistScreenShakeEnabled(renderer.screenShakeEnabled);
}
for (const button of shakeButtons) button?.addEventListener('click', toggleShake);
updateShakeButtons();

function applySettings(write = true) {
  if (write && !savePreferences(prefs)) notice('设置已生效，浏览器未能记住本次更改。');
  sound.configure?.(prefs.muted, prefs.music, prefs.effects);
  if (mobMuteBtn) mobMuteBtn.textContent = prefs.muted ? '静音' : '♪';
  document.body.classList.toggle('reduce-motion', prefs.reducedMotion);
  renderer.compactMap = prefs.compactMap;
  renderer.trialGhost = prefs.trialGhost;
  renderer.reducedMotion = prefs.reducedMotion;
  menu?.syncToggles();
  dirty = true;
}
applySettings(false);
function toggleMute(): void {
  sound.unlock();
  prefs.muted = !prefs.muted;
  applySettings();
}
function toggleFullscreen(): void {
  const promise = document.fullscreenElement ? document.exitFullscreen?.() : document.documentElement.requestFullscreen?.();
  if (promise) void promise.catch(() => notice('浏览器不允许全屏，可以尝试横屏游玩。'));
  else notice('此浏览器不支持全屏，可以尝试横屏游玩。');
}
const touchControls = import.meta.env.VITE_ENABLE_MOBILE !== 'false'
  ? new TouchControlsController(input, () => sound.unlock(), toggleMute, toggleFullscreen)
  : null;

function resetInputs(): void {
  touchControls?.resetInputs();
  input.clearInputs();
}
function handleFocusLoss(): void {
  resetInputs();
  pauseOnFocusLoss(state);
  simulation.reset();
  menu?.sync();
  dirty = true;
}
window.addEventListener('blur', handleFocusLoss);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) handleFocusLoss();
  sound.backgrounded?.(document.hidden);
  simulation.reset();
});

function fitCanvasSize(): void {
  const portrait = !!touchControls?.isEnabled() && window.innerHeight > window.innerWidth;
  const scale = Math.max(.01, Math.min(window.innerWidth / HD_WIDTH, (window.innerHeight - (portrait ? 246 : 0)) / HD_HEIGHT));
  const width = Math.round(HD_WIDTH * scale);
  const height = Math.round(HD_HEIGHT * scale);
  // Keep UI legible without allocating 4x as many pixels on small phones.
  currentDpr = Math.min(2, Math.max(1, Math.ceil(scale * (window.devicePixelRatio || 1) * 2) / 2));
  if (canvas.width !== HD_WIDTH * currentDpr) canvas.width = HD_WIDTH * currentDpr;
  if (canvas.height !== HD_HEIGHT * currentDpr) canvas.height = HD_HEIGHT * currentDpr;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  dirty = true;
}
window.addEventListener('resize', fitCanvasSize);
window.addEventListener('orientationchange', () => window.setTimeout(fitCanvasSize, 120));
document.addEventListener('fullscreenchange', fitCanvasSize);
fitCanvasSize();
void document.fonts?.ready.then(fitCanvasSize);
const unlockAudio = () => sound.unlock();
window.addEventListener('keydown', unlockAudio, { once: true, capture: true });
window.addEventListener('pointerdown', unlockAudio, { once: true, capture: true });
pauseButton?.addEventListener('click', () => { pauseButton.blur(); input.triggerVirtualTap('pause'); });

function enter(next: GameState, events: GameAudioEvents = {}) {
  resetInputs();
  Object.assign(state, next);
  sound.playEvents(events);
  renderer.interactiveButtons = [];
  simulation.reset();
  dirty = true;
}
if (menuElement) {
  menu = new GameMenu(menuElement, state, prefs, {
    start: (index) => {
      if (state.mode === 'title') {
        state.selectedTitleLevel = index;
        enter(startSelectedTitleLevel(state), { jump: true });
      } else enter(startNewGame(index, true, extractProgress(state)), { jump: true });
    },
    home: () => enter(enterHomestead(extractProgress(state)), { jump: true }),
    title: () => {
      const carry = extractProgress(state);
      enter(createTitleState(carry.saveData, carry));
    },
    resume: () => {
      resetInputs();
      state.mode = 'playing';
      touchControls?.syncWithState(state);
      simulation.reset();
      dirty = true;
    },
    rush: () => enter(startBossRush(extractProgress(state)), { bossIntro: true }),
    practice: (wave) => enter(startBossPractice(wave, extractProgress(state)), { bossIntro: true }),
    trial: (index) => enter(startTimeTrial(index, extractProgress(state, false)), { windChime: true }),
    mute: toggleMute, fullscreen: toggleFullscreen, shake: () => renderer.screenShakeEnabled, toggleShake,
    touch: () => touchControls?.isEnabled() ?? null,
    toggleTouch: () => { resetInputs(); touchControls?.toggleManual(); fitCanvasSize(); },
    tick: (confirm) => sound.uiTick(confirm), preferencesChanged: applySettings,
  });
}

function routeClick(snapshot: InputSnapshot, uiAudio: GameAudioEvents) {
  const click = input.consumeClick();
  if (!click) return;
  if (state.journalOpen) {
    snapshot.journalPressed = true;
    snapshot.confirmPressed = snapshot.attackPressed = false;
    return;
  }
  // A tap on the backdrop never chooses an option by mistake.
  if (state.mode !== 'playing' || state.homesteadModal || state.blessingChoices.length) {
    snapshot.confirmPressed = snapshot.attackPressed = false;
  }
  for (let i = renderer.interactiveButtons.length - 1; i >= 0; i--) {
    const { id, rect: r } = renderer.interactiveButtons[i];
    if (click.x < r.x || click.x > r.x + r.w || click.y < r.y || click.y > r.y + r.h) continue;
    snapshot.confirmPressed = snapshot.attackPressed = false;
    if (id.startsWith('blessing:')) applyBlessingChoice(state, Number(id.slice(9)), uiAudio);
    else if (id === 'go_homestead') snapshot.homesteadPressed = true;
    else if (id === 'resume_game' || id === 'confirm_transition') snapshot.confirmPressed = true;
    else if (id === 'restart_stage') snapshot.restartPressed = true;
    else if (state.homesteadModal !== null) {
      const result = handleHomesteadButton(state, id, uiAudio);
      if (result.type === 'launch_stage') {
        enter(startNewGame(result.stageIndex, true, extractProgress(state)));
        uiAudio.jump = true;
      } else if (result.type === 'start_boss_rush') enter(startBossRush(extractProgress(state), uiAudio));
    }
    break;
  }
}

let wasTouch = touchControls?.isEnabled();
function tick(dt: number): void {
  if (input.consumeMuteToggle()) toggleMute();
  if (!menu?.visible) {
    const snapshot = input.poll();
    const events: GameAudioEvents = {};
    const defendingMenu = !!state.dialogueQueue.length || state.journalOpen || state.blessingChoices.length > 0 || state.homesteadModal !== null;
    if (prefs.quickText && state.dialogueQueue.length) state.dialogueCharCount = state.dialogueQueue[0].text.length;
    if (prefs.holdAttack && snapshot.attackHeld && !defendingMenu && state.mode === 'playing' &&
        state.bossIntroTimer <= 0 && state.player.attackCooldown <= dt) {
      snapshot.attackPressed = true;
    }
    routeClick(snapshot, events);
    const before = state.mode;
    const oldRun = state.trial;
    const audioEvents = stepGame(state, snapshot, dt);
    if (state.mode !== before || state.trial !== oldRun ||
        (defendingMenu && !state.dialogueQueue.length && !state.blessingChoices.length && !state.homesteadModal && !state.journalOpen)) resetInputs();
    sound.playEvents({ ...events, ...audioEvents });
    dirty = true;
    menu?.sync();
  }
  const boss = state.bossTriggered ? state.enemies.find(e => e.alive && isBossKind(e.kind)) : undefined;
  sound.updateBgm(dt, state.level.biome, state.mode, boss?.phase ?? 0, state.isHomestead, state.saveData.jukeboxTrack);
}

function frame(now: number): void {
  simulation.run(now, tick);
  if (wasTouch !== touchControls?.isEnabled()) { wasTouch = touchControls?.isEnabled(); fitCanvasSize(); }
  if (dirty) {
    dirty = false;
    touchControls?.syncWithState(state);
    story?.sync(!!wasTouch);
    if (pauseButton) pauseButton.hidden = state.mode !== 'playing' || !!(state.dialogueQueue.length || state.blessingChoices.length || state.homesteadModal || state.journalOpen);
    if (state.mode !== 'title' || !menu) {
      ctx.save();
      ctx.setTransform(currentDpr, 0, 0, currentDpr, 0, 0);
      renderer.render(ctx, state, !!wasTouch);
      ctx.restore();
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
