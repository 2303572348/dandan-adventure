import { afterEach, describe, expect, it, vi } from 'vitest';
import { HOMECOMING_DIALOGUE } from '../src/game/story';
import { GameMode, GameState, HD_HEIGHT, HD_WIDTH, TILE_SIZE } from '../src/game/types';

vi.mock('../src/audio/soundEngine', () => ({
  SoundEngine: class {
    unlock() {}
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

async function runEndScreen(mode: GameMode, action: 'click' | 'confirm' | 'home-key', isBossRush = false) {
  vi.resetModules();
  const engine = await import('../src/game/gameEngine');
  const { GameRenderer } = await import('../src/art/renderer');
  const state = engine.createGameState(5, mode, undefined, false);
  state.saveData.xiaoJingRescued = true;
  state.xiaoJingFreed = true;
  state.isBossRush = isBossRush;
  const ordinaryHome = engine.enterHomestead(engine.extractProgress(state));
  vi.spyOn(engine, 'createTitleState').mockReturnValue(state);
  const step = vi.spyOn(engine, 'stepGame');
  const render = vi.spyOn(GameRenderer.prototype, 'render');

  const canvas = mockCanvas();
  const mockWindow = Object.assign(new EventTarget(), {
    location: { search: '' },
    innerWidth: HD_WIDTH,
    innerHeight: HD_HEIGHT,
    matchMedia: () => ({ matches: false }),
  });
  const requestFrame = vi.fn<(callback: FrameRequestCallback) => number>();
  vi.stubGlobal('requestAnimationFrame', requestFrame);
  vi.stubGlobal('window', mockWindow);
  vi.stubGlobal('document', Object.assign(new EventTarget(), {
    createElement: mockCanvas,
    getElementById: (id: string) => id === 'game-canvas' ? canvas : null,
    body: { classList: { toggle() {} } },
  }));
  await import('../src/main');
  const time = performance.now();
  requestFrame.mock.calls[0][0](time + 1000 / 60);

  if (action === 'click') {
    const button = (render.mock.contexts[0] as InstanceType<typeof GameRenderer>).interactiveButtons
      .find(({ id }) => id === 'go_homestead');
    expect(button).toBeDefined();
    const { x, y, w, h } = button!.rect;
    canvas.dispatchEvent(Object.assign(new Event('pointerdown'), {
      button: 0, pointerType: 'mouse', clientX: x + w / 2, clientY: y + h / 2,
    }));
  } else {
    mockWindow.dispatchEvent(Object.assign(new Event('keydown'), {
      code: action === 'confirm' ? 'Enter' : 'KeyB',
    }));
  }
  requestFrame.mock.calls[1][0](time + 2000 / 60);
  if (action === 'click') {
    // A generic canvas click can also confirm victory, so verify that the button handled it.
    expect(step.mock.calls[1][1]).toMatchObject({ homesteadPressed: true, confirmPressed: false });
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

  it('enters the farm normally with B on the game-over screen', async () => {
    const { state, ordinaryHome } = await runEndScreen('gameover', 'home-key');
    expect(arrival(state)).toEqual(arrival(ordinaryHome));
  });
});
