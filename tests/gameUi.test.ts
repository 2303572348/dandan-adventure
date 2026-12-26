import { afterEach, describe, expect, it, vi } from 'vitest';
import { HOMECOMING_DIALOGUE } from '../src/game/story';
import { GameMode, GameState, HD_HEIGHT, HD_WIDTH, TILE_SIZE, TileType, WORLD_VIEW_W } from '../src/game/types';

vi.mock('../src/audio/soundEngine', () => ({
  SoundEngine: class {
    unlock() {}
    isMuted() { return false; }
    toggleMute() {}
    playEvents() {}
    updateBgm() {}
  },
}));

function mockCanvas() {
  const noop = () => {};
  const drawImage: CanvasRenderingContext2D['drawImage'] = noop;
  const gradient = () => ({ addColorStop: noop });
  const canvas = Object.assign(new EventTarget(), {
    style: {},
    width: HD_WIDTH,
    height: HD_HEIGHT,
    getContext: () => ctx,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: HD_WIDTH, height: HD_HEIGHT }),
  });
  const ctx = {
    canvas,
    globalAlpha: 1,
    beginPath: noop, clearRect: noop, clip: noop, closePath: noop, drawImage,
    fill: noop, fillRect: noop, fillText: noop, lineTo: noop, moveTo: noop, rect: noop,
    restore: noop, rotate: noop, save: noop, scale: noop, setTransform: noop,
    stroke: noop, translate: noop, arc: noop,
    createLinearGradient: gradient, createRadialGradient: gradient,
  };
  return canvas;
}

class MockButton extends EventTarget {
  textContent = '';
  setAttribute = vi.fn();
}

async function setupGame(
  createState?: (engine: typeof import('../src/game/gameEngine')) => GameState,
  mobile = false,
  localStorage?: Pick<Storage, 'getItem' | 'setItem'>
) {
  vi.resetModules();
  vi.stubEnv('VITE_ENABLE_MOBILE', String(mobile));
  const engine = await import('../src/game/gameEngine');
  const { GameRenderer } = await import('../src/art/renderer');
  const biomeArt = await import('../src/art/biomeArt');
  const drawBackground = vi.spyOn(biomeArt, 'drawBiomeBackground');
  const createTitleState = vi.spyOn(engine, 'createTitleState');
  if (createState) createTitleState.mockReturnValue(createState(engine));
  const step = vi.spyOn(engine, 'stepGame');
  const render = vi.spyOn(GameRenderer.prototype, 'render');

  const canvas = mockCanvas();
  const mockWindow = Object.assign(new EventTarget(), {
    location: { search: '' },
    innerWidth: mobile ? 390 : HD_WIDTH,
    innerHeight: mobile ? 844 : HD_HEIGHT,
    matchMedia: (query: string) => ({ matches: mobile && query === '(pointer: coarse)' }),
    localStorage,
  });
  const toggleQuickbarClass = vi.fn();
  const shakeButton = new MockButton();
  const mobileShakeButton = new MockButton();
  const storageNotice = { textContent: '' };
  const elements: Record<string, unknown> = {
    'game-canvas': canvas,
    'mobile-quickbar': { classList: { toggle: toggleQuickbarClass } },
    'shake-toggle': shakeButton,
    'btn-mob-shake': mobileShakeButton,
    'storage-notice': storageNotice,
  };
  const mockDocument = Object.assign(new EventTarget(), {
    hidden: false,
    createElement: mockCanvas,
    getElementById: (id: string) => elements[id] ?? null,
    body: { classList: { toggle() {} } },
  });
  const requestFrame = vi.fn<(callback: FrameRequestCallback) => number>();
  vi.stubGlobal('requestAnimationFrame', requestFrame);
  vi.stubGlobal('HTMLButtonElement', MockButton);
  vi.stubGlobal('window', mockWindow);
  vi.stubGlobal('document', mockDocument);
  await import('../src/main');
  const state = createTitleState.mock.results[0].value as GameState;
  let time = performance.now();
  const frame = () => requestFrame.mock.lastCall![0](time += 1000 / 60);
  const key = (code: string, repeat = false, target?: MockButton) => {
    const event = Object.assign(new Event('keydown', { cancelable: true }), { code, repeat });
    if (target) Object.defineProperty(event, 'target', { value: target });
    mockWindow.dispatchEvent(event);
    return event;
  };
  const pointer = (x: number, y: number, pointerType = 'mouse', button = 0) => {
    canvas.dispatchEvent(Object.assign(new Event('pointerdown'), {
      button, pointerType, clientX: x, clientY: y,
    }));
  };
  const renderer = () => render.mock.contexts[0] as InstanceType<typeof GameRenderer>;
  return {
    engine, state, frame, key, pointer, renderer, step, mockWindow, mockDocument, toggleQuickbarClass,
    drawBackground, shakeButton, mobileShakeButton, storageNotice, canvas,
  };
}

async function runEndScreen(
  mode: GameMode,
  action: 'click' | 'tap' | 'confirm' | 'home-key',
  isBossRush = false,
  litCheckpoint = false
) {
  const { engine, state, frame, key, pointer, renderer, step, toggleQuickbarClass } = await setupGame((engine) => {
    const state = isBossRush ? engine.startBossRush() : engine.createGameState(5, mode, undefined, false);
    state.mode = mode;
    state.saveData.xiaoJingRescued = true;
    state.xiaoJingFreed = true;
    if (litCheckpoint) state.checkpoints[0].lit = true;
    if (isBossRush) {
      state.bossTriggered = true;
      state.bossRushWave = 2;
      state.bossRushTimer = 30;
    }
    return state;
  }, action === 'tap');
  const ordinaryHome = engine.enterHomestead(engine.extractProgress(state));
  frame();

  if (action === 'click' || action === 'tap') {
    const buttons = renderer().interactiveButtons;
    const button = buttons.find(({ id }) => id === 'go_homestead');
    expect(button).toBeDefined();
    const { x, y, w, h } = button!.rect;
    if (mode === 'gameover') {
      expect(buttons.map(({ id }) => id)).toEqual(litCheckpoint
        ? ['confirm_transition', 'restart_stage', 'go_homestead']
        : ['confirm_transition', 'go_homestead']);
      if (action === 'tap') {
        expect(toggleQuickbarClass).toHaveBeenLastCalledWith('active', false);
        for (const { rect } of buttons.slice(0, -1)) expect(rect.y + rect.h).toBeLessThan(y);
        expect(x + w).toBeLessThan(1146);
        expect(y + h).toBeLessThan(658);
      } else {
        for (const { rect } of buttons.slice(0, -1)) expect(rect.x + rect.w).toBeLessThan(x);
        expect(x + w).toBeLessThan(950);
      }
    }
    pointer(x + w / 2, y + h / 2, action === 'tap' ? 'touch' : 'mouse');
  } else {
    key(action === 'confirm' ? 'Enter' : 'KeyB');
  }
  frame();
  expect(step.mock.results.at(-1)?.value).toMatchObject({ jump: true });
  if (action === 'click' || action === 'tap') {
    expect(step.mock.lastCall![1]).toMatchObject({ homesteadPressed: true, confirmPressed: false, attackPressed: false });
  }
  return { state, ordinaryHome };
}

function arrival(state: GameState) {
  return {
    mode: state.mode,
    isHomestead: state.isHomestead,
    dialogue: state.dialogueQueue,
    player: { x: state.player.x, y: state.player.y },
    cat: { x: state.cat.x, y: state.cat.y, facing: state.cat.facing, idleAction: state.cat.idleAction },
    cameraX: state.cameraX,
  };
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('Rendering work', () => {
  it('reuses the minimap terrain and redraws it when a switch adds a bridge or the level changes', async () => {
    const { canvas, engine, state, frame } = await setupGame((engine) => engine.startNewGame(0, false), false, {
      getItem: (key) => key === 'dandan_options_v1' ? '{"compactMap":false}' : null,
      setItem: () => {},
    });
    const drawImage = vi.spyOn(canvas.getContext(), 'drawImage');
    const minimap = () => drawImage.mock.calls.find((call) => call[1] === 974 && call[2] === 46)?.[0];
    frame();
    const originalMinimap = minimap();
    expect(originalMinimap).toMatchObject({ width: 278, height: 76 });
    drawImage.mockClear();
    frame();
    expect(minimap()).toBe(originalMinimap);

    const beforeBridge = state.tiles;
    const plate = state.switches[0];
    const bridge = plate.bridgeTiles[0];
    Object.assign(state.player, { x: plate.x, y: plate.y, vx: 0, vy: 0 });
    drawImage.mockClear();
    frame();
    const withBridge = minimap();
    expect(plate.pressed).toBe(true);
    expect(beforeBridge[bridge.ty][bridge.tx]).not.toBe(bridge.tile);
    expect(state.tiles[bridge.ty][bridge.tx]).toBe(bridge.tile);
    expect(withBridge).toBeDefined();
    expect(withBridge).not.toBe(originalMinimap);
    drawImage.mockClear();
    frame();
    expect(minimap()).toBe(withBridge);

    Object.assign(state, engine.startNewGame(1, false));
    drawImage.mockClear();
    frame();
    expect(minimap()).toBeDefined();
    expect(minimap()).not.toBe(withBridge);
  });

  it('skips offscreen slash arcs and keeps arcs that can reach across the screen edge', async () => {
    const { state, frame } = await setupGame((engine) => engine.startNewGame(0, false));
    const art = await import('../src/art/pixelRenderer');
    const drawSlash = vi.spyOn(art, 'drawPixelSlashArc');
    state.slashes.push(
      { x: -200, y: 100, facing: 1, life: 0.5, maxLife: 0.5 },
      { x: WORLD_VIEW_W + 12, y: 100, facing: -1, life: 0.5, maxLife: 0.5, isHammer: true },
    );
    frame();
    expect(drawSlash).toHaveBeenCalledTimes(2);
    expect(drawSlash.mock.calls.every((call) => call[1] === WORLD_VIEW_W + 19)).toBe(true);
  });

  it('only sets up the reflection pass when a liquid surface enters view', async () => {
    const { state } = await setupGame((engine) => engine.startNewGame(0, false));
    const { drawWaterAndLavaReflections } = await import('../src/art/lightingPostFx');
    const { BIOME_PALETTES } = await import('../src/art/palette');
    const canvas = mockCanvas();
    const context = canvas.getContext();
    const save = vi.spyOn(context, 'save');
    const restore = vi.spyOn(context, 'restore');
    const draw = () => drawWaterAndLavaReflections(context as unknown as CanvasRenderingContext2D,
      state, BIOME_PALETTES.farm, 0, 0, 0);
    for (const row of state.tiles) row.fill(TileType.Air);

    draw();
    expect(save).not.toHaveBeenCalled();
    expect(restore).not.toHaveBeenCalled();

    state.tiles[4][0] = TileType.Water;
    draw();
    expect(save).toHaveBeenCalledTimes(2);
    expect(restore).toHaveBeenCalledTimes(2);
  });
});

describe('Screen shake controls', () => {
  it('suppresses camera motion in reduced motion mode even when shake is enabled', async () => {
    const { state, frame, drawBackground } = await setupGame((engine) => engine.startNewGame(0, false), true, {
      getItem: (key) => key === 'dandan_options_v1' ? '{"reducedMotion":true}' : null,
      setItem: () => {},
    });
    vi.spyOn(Math, 'random').mockReturnValue(.875);
    state.shakeTimer = .5;
    state.shakeIntensity = 8;
    frame();
    expect(drawBackground.mock.lastCall?.[3]).toBe(Math.round(state.cameraX));
    expect(drawBackground.mock.lastCall?.[5]).toBe(Math.round(state.cameraY));
  });
  it.each(['pause key', 'window blur'])('stops camera offsets after %s and restores shake on resume', async (pauseAction) => {
    const { state, frame, key, drawBackground, mockWindow } = await setupGame(
      (engine) => engine.startNewGame(0, false)
    );
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.875);
    state.shakeTimer = 0.5;
    state.shakeIntensity = 8;
    frame();
    expect(drawBackground.mock.lastCall?.[3]).toBe(Math.round(state.cameraX) + 6);
    expect(drawBackground.mock.lastCall?.[5]).toBe(Math.round(state.cameraY) + 6);
    const timerBeforePause = state.shakeTimer;

    if (pauseAction === 'pause key') key('KeyP');
    else mockWindow.dispatchEvent(new Event('blur'));
    for (const value of [0, 0.5, 0.875]) {
      random.mockReturnValue(value);
      frame();
      expect(state.mode).toBe('paused');
      expect(state.shakeTimer).toBe(timerBeforePause);
      expect(drawBackground.mock.lastCall?.[3]).toBe(Math.round(state.cameraX));
      expect(drawBackground.mock.lastCall?.[5]).toBe(Math.round(state.cameraY));
    }

    key('Enter');
    frame();
    expect(state.mode).toBe('playing');
    frame();
    expect(state.shakeTimer).toBeLessThan(timerBeforePause);
    expect(drawBackground.mock.lastCall?.[3]).toBe(Math.round(state.cameraX) + 6);
    expect(drawBackground.mock.lastCall?.[5]).toBe(Math.round(state.cameraY) + 6);
  });

  it.each([false, true])('toggles the rendered camera offset and saves the choice (mobile = %s)', async (mobile) => {
    const saved = new Map<string, string>();
    const storage = {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => { saved.set(key, value); },
    };
    const game = await setupGame(undefined, mobile, storage);
    vi.spyOn(Math, 'random').mockReturnValue(0.875);
    const { state, frame, drawBackground, shakeButton, mobileShakeButton } = game;
    state.shakeTimer = 0.5;
    state.shakeIntensity = 8;
    frame();
    if (mobile) expect(game.toggleQuickbarClass).toHaveBeenCalledWith('settings-visible', true);
    expect(drawBackground.mock.lastCall?.[3]).toBe(Math.round(state.cameraX) + 6);
    expect(drawBackground.mock.lastCall?.[5]).toBe(Math.round(state.cameraY) + 6);

    (mobile ? mobileShakeButton : shakeButton).dispatchEvent(new Event('click'));
    frame();
    expect(drawBackground.mock.lastCall?.[3]).toBe(Math.round(state.cameraX));
    expect(drawBackground.mock.lastCall?.[5]).toBe(Math.round(state.cameraY));
    expect(state.shakeTimer).toBeGreaterThan(0);
    expect(shakeButton.textContent).toBe('镜头震动：关');
    expect(mobileShakeButton.setAttribute).toHaveBeenLastCalledWith('aria-pressed', 'false');
    expect(Array.from(saved.values())).toEqual(['off']);

    const reloaded = await setupGame(undefined, mobile, storage);
    reloaded.frame();
    expect(reloaded.shakeButton.textContent).toBe('镜头震动：关');
    expect(reloaded.renderer().screenShakeEnabled).toBe(false);
  });

  it('keeps melee hitstop and hit audio when camera shake is off', async () => {
    const game = await setupGame((engine) => engine.startNewGame(0, false));
    const { SoundEngine } = await import('../src/audio/soundEngine');
    const played = vi.spyOn(SoundEngine.prototype, 'playEvents');
    vi.spyOn(Math, 'random').mockReturnValue(0.875);
    const { state, frame, key, shakeButton, drawBackground } = game;
    shakeButton.dispatchEvent(new Event('click'));

    for (let i = 0; i < 20; i++) frame();
    state.cat.assistCooldown = 30;
    const enemy = state.enemies[0];
    enemy.hp = 20;
    enemy.x = state.player.x + state.player.w + 8;
    enemy.y = state.player.y + state.player.h - enemy.h;
    enemy.vx = 0;
    key('KeyJ');
    for (let i = 0; i < 20 && state.hitStopTimer === 0; i++) frame();

    expect(state.hitStopTimer).toBeGreaterThan(0);
    expect(played).toHaveBeenLastCalledWith(expect.objectContaining({ hitEnemy: true }));
    expect(drawBackground.mock.lastCall?.[3]).toBe(Math.round(state.cameraX));
    expect(drawBackground.mock.lastCall?.[5]).toBe(Math.round(state.cameraY));
    const x = state.player.x;
    key('KeyD');
    frame();
    expect(state.player.x).toBe(x);
  });
});

describe('Storage notices', () => {
  it('retries a failed save while paused without resuming the game or advancing shake', async () => {
    vi.useFakeTimers();
    let raw: string | null = null;
    const storage = {
      getItem: vi.fn(() => raw),
      setItem: vi.fn((_key: string, value: string) => { raw = value; }),
    };
    const { storageNotice, frame, key, state } = await setupGame(
      (engine) => engine.startNewGame(0, false), false, storage
    );
    const { persistSaveData } = await import('../src/game/saveSystem');
    const original = raw;
    state.shakeTimer = 0.5;
    key('KeyP');
    frame();
    expect(state.mode).toBe('paused');

    storage.setItem.mockImplementationOnce(() => { throw new DOMException('Full', 'QuotaExceededError'); });
    state.saveData.coins = 135;
    persistSaveData(state.saveData);
    expect(raw).toBe(original);
    expect(storageNotice.textContent).toContain('将自动重试');

    vi.advanceTimersByTime(1000);
    frame();
    expect(raw).toBe(JSON.stringify(state.saveData));
    expect(state.mode).toBe('paused');
    expect(state.shakeTimer).toBe(0.5);
  });

  it('shows a startup fallback notice and keeps the unreadable original when play starts', async () => {
    vi.useFakeTimers();
    const storage = { getItem: vi.fn(() => '{broken'), setItem: vi.fn() };
    const { state, storageNotice, key, frame } = await setupGame(undefined, false, storage);
    expect(storageNotice.textContent).toContain('原存档已保留');
    expect(state.player.coins).toBe(60);
    key('Enter');
    frame();
    expect(state.mode).toBe('playing');
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('lets an error notice expire during repeated failures and shows it after the cooldown', async () => {
    vi.useFakeTimers();
    const storage = {
      getItem: vi.fn(() => null),
      setItem: vi.fn(() => { throw new DOMException('Full', 'QuotaExceededError'); }),
    };
    const { storageNotice, frame, key, state } = await setupGame(undefined, false, storage);
    const { persistSaveData } = await import('../src/game/saveSystem');
    key('Enter');
    frame();
    expect(state.mode).toBe('playing');
    expect(storageNotice.textContent).toContain('存档保存失败');
    for (let i = 0; i < 7; i++) {
      vi.advanceTimersByTime(1000);
      persistSaveData(state.saveData);
    }
    expect(storageNotice.textContent).toBe('');
    vi.advanceTimersByTime(5000);
    persistSaveData(state.saveData);
    expect(storageNotice.textContent).toContain('存档保存失败');
  });
});

describe('Focused native buttons', () => {
  it.each(['Enter', 'NumpadEnter', 'Space'])(
    'lets %s activate a toolbar button while paused without also sending game input', async (code) => {
      const { state, frame, key, step, shakeButton, renderer, mockWindow } = await setupGame(
        (engine) => engine.startNewGame(0, false)
      );
      mockWindow.dispatchEvent(new Event('blur'));
      expect(state.mode).toBe('paused');

      const press = key(code, false, shakeButton);
      expect(press.defaultPrevented).toBe(false);
      // Simulate the native click that the browser dispatches for this key.
      shakeButton.dispatchEvent(new Event('click'));
      frame();
      expect(renderer().screenShakeEnabled).toBe(false);
      expect(step.mock.lastCall![1]).toMatchObject({
        confirmPressed: false, jumpPressed: false, jumpHeld: false,
      });
      expect(state.mode).toBe('paused');

      key(code);
      frame();
      expect(state.mode).toBe('playing');
    }
  );

  it('keeps Enter on a toolbar button from starting a game on the title screen', async () => {
    const { state, frame, key, mobileShakeButton } = await setupGame(undefined, true);
    key('Enter', false, mobileShakeButton);
    frame();
    expect(state.mode).toBe('title');
    key('Enter');
    frame();
    expect(state.mode).toBe('playing');
  });
});

describe('Return to homestead button', () => {
  it('uses the same story, player, cat and camera positions as victory keyboard confirm', async () => {
    const { state: clicked } = await runEndScreen('victory', 'click');
    const { state: confirmed } = await runEndScreen('victory', 'confirm');
    expect(arrival(clicked)).toEqual(arrival(confirmed));
    expect(clicked).toMatchObject({ mode: 'playing', isHomestead: true, dialogueQueue: HOMECOMING_DIALOGUE });
    expect(clicked.player).toMatchObject({ x: clicked.xiaoJingPos!.x - 42, y: 16 * TILE_SIZE - clicked.player.h });
    expect(clicked.cat).toMatchObject({
      x: clicked.xiaoJingPos!.x + 23, y: 16 * TILE_SIZE - clicked.cat.h, facing: -1, idleAction: 'loaf',
    });
  });

  it.each([
    ['stage_clear', false],
    ['victory', true],
  ] as const)('enters the farm normally from %s (boss rush = %s)', async (mode, isBossRush) => {
    const { state, ordinaryHome } = await runEndScreen(mode, 'click', isBossRush);
    expect(arrival(state)).toEqual(arrival(ordinaryHome));
    expect(state.dialogueQueue).toHaveLength(0);
  });

  it.each([
    ['click', false, false],
    ['tap', false, true],
    ['click', true, false],
    ['tap', true, false],
  ] as const)('matches B on defeat via %s (boss rush = %s, checkpoint = %s)', async (action, isBossRush, litCheckpoint) => {
    const clicked = await runEndScreen('gameover', action, isBossRush, litCheckpoint);
    const keyboard = await runEndScreen('gameover', 'home-key', isBossRush, litCheckpoint);
    expect(clicked.state).toEqual(clicked.ordinaryHome);
    expect(clicked.state).toEqual(keyboard.state);
  });
});

describe('Focus loss', () => {
  it.each(['blur', 'visibilitychange'])('pauses active play on %s and waits for manual input', async (event) => {
    const { state, step, frame, key, pointer, renderer, mockWindow, mockDocument } = await setupGame(
      (engine) => engine.startNewGame(0, false)
    );
    frame();
    state.player.jumpBufferTimer = 0.1;
    state.player.bufferedAttack = { timeLeft: 0.1, downHeld: true };
    state.player.bufferedDash = { timeLeft: 0.1, facing: 1 };
    key('KeyA');
    key('Space');
    key('KeyP');
    pointer(770, 445);
    pointer(770, 445, 'mouse', 2);

    if (event === 'visibilitychange') mockDocument.hidden = true;
    (event === 'blur' ? mockWindow : mockDocument).dispatchEvent(new Event(event));
    expect(state.mode).toBe('paused');
    expect(state.player).toMatchObject({ jumpBufferTimer: 0, bufferedAttack: null, bufferedDash: null });

    mockDocument.hidden = false;
    mockDocument.dispatchEvent(new Event('visibilitychange'));
    mockWindow.dispatchEvent(new Event('focus'));
    key('KeyP', true);
    const { x, y, hp } = state.player;
    frame();
    expect(step.mock.lastCall![1]).toMatchObject({
      left: false, jumpHeld: false, jumpPressed: false, attackPressed: false, dashPressed: false,
      pausePressed: false, confirmPressed: false,
    });
    expect(state.mode).toBe('paused');
    expect(state.player).toMatchObject({ x, y, hp });

    pointer(40, 40);
    frame();
    expect(state.mode).toBe('paused');

    if (event === 'blur') {
      key('KeyP');
    } else {
      const resume = renderer().interactiveButtons.find(({ id }) => id === 'resume_game')!.rect;
      pointer(resume.x + resume.w / 2, resume.y + resume.h / 2);
    }
    frame();
    expect(state.mode).toBe('playing');
  });

  it.each(['title', 'paused', 'gameover', 'stage_clear', 'victory', 'homestead', 'journal', 'dialogue', 'blessing'] as const)(
    'preserves %s on blur and hide', async (screen) => {
      const { state, mockWindow, mockDocument } = await setupGame((engine) => {
        if (screen === 'homestead') return engine.enterHomestead();
        if (screen === 'dialogue') return engine.startNewGame(0, true);
        if (screen === 'journal' || screen === 'blessing') {
          const state = engine.startNewGame(0, false);
          state.journalOpen = screen === 'journal';
          if (screen === 'blessing') state.blessingChoices = ['iron_shell', 'dash_fire', 'swift_breeze'];
          return state;
        }
        return engine.createGameState(0, screen, undefined, false);
      });
      const { mode, journalOpen, dialogueQueue, blessingChoices } = state;
      state.player.jumpBufferTimer = 0.1;
      mockWindow.dispatchEvent(new Event('blur'));
      mockDocument.hidden = true;
      mockDocument.dispatchEvent(new Event('visibilitychange'));
      expect(state).toMatchObject({ mode, journalOpen, dialogueQueue, blessingChoices });
      expect(state.player.jumpBufferTimer).toBe(0);
    }
  );
});
