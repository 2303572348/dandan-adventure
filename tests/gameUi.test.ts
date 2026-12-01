import { afterEach, describe, expect, it, vi } from 'vitest';
import { HOMECOMING_DIALOGUE } from '../src/game/story';
import { GameMode, GameState, HD_HEIGHT, HD_WIDTH, TILE_SIZE } from '../src/game/types';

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
    beginPath: noop, clearRect: noop, clip: noop, closePath: noop, drawImage: noop,
    fill: noop, fillRect: noop, fillText: noop, lineTo: noop, moveTo: noop, rect: noop,
    restore: noop, rotate: noop, save: noop, scale: noop, setTransform: noop,
    stroke: noop, translate: noop, arc: noop,
    createLinearGradient: gradient, createRadialGradient: gradient,
  };
  return canvas;
}

async function setupGame(createState: (engine: typeof import('../src/game/gameEngine')) => GameState, mobile = false) {
  vi.resetModules();
  vi.stubEnv('VITE_ENABLE_MOBILE', String(mobile));
  const engine = await import('../src/game/gameEngine');
  const { GameRenderer } = await import('../src/art/renderer');
  const state = createState(engine);
  vi.spyOn(engine, 'createTitleState').mockReturnValue(state);
  const step = vi.spyOn(engine, 'stepGame');
  const render = vi.spyOn(GameRenderer.prototype, 'render');

  const canvas = mockCanvas();
  const mockWindow = Object.assign(new EventTarget(), {
    location: { search: '' },
    innerWidth: mobile ? 390 : HD_WIDTH,
    innerHeight: mobile ? 844 : HD_HEIGHT,
    matchMedia: () => ({ matches: mobile }),
  });
  const toggleQuickbarClass = vi.fn();
  const elements: Record<string, unknown> = {
    'game-canvas': canvas,
    'mobile-quickbar': { classList: { toggle: toggleQuickbarClass } },
  };
  const mockDocument = Object.assign(new EventTarget(), {
    hidden: false,
    createElement: mockCanvas,
    getElementById: (id: string) => elements[id] ?? null,
    body: { classList: { toggle() {} } },
  });
  const requestFrame = vi.fn<(callback: FrameRequestCallback) => number>();
  vi.stubGlobal('requestAnimationFrame', requestFrame);
  vi.stubGlobal('window', mockWindow);
  vi.stubGlobal('document', mockDocument);
  await import('../src/main');
  let time = performance.now();
  const frame = () => requestFrame.mock.lastCall![0](time += 1000 / 60);
  const key = (code: string, repeat = false) => {
    mockWindow.dispatchEvent(Object.assign(new Event('keydown'), { code, repeat }));
  };
  const pointer = (x: number, y: number, pointerType = 'mouse', button = 0) => {
    canvas.dispatchEvent(Object.assign(new Event('pointerdown'), {
      button, pointerType, clientX: x, clientY: y,
    }));
  };
  const renderer = () => render.mock.contexts[0] as InstanceType<typeof GameRenderer>;
  return { engine, state, frame, key, pointer, renderer, step, mockWindow, mockDocument, toggleQuickbarClass };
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
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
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
