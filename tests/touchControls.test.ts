import { afterEach, describe, expect, it, vi } from 'vitest';
import { startNewGame } from '../src/game/gameEngine';
import { InputManager } from '../src/input/inputManager';
import { TouchControlsController } from '../src/input/touchControls';

class MockElement extends EventTarget {
  private readonly classes = new Set<string>();
  private readonly capturedPointers = new Set<number>();
  readonly classList = {
    add: (name: string) => this.classes.add(name),
    remove: (name: string) => this.classes.delete(name),
    contains: (name: string) => this.classes.has(name),
    toggle: (name: string, force: boolean) => force ? this.classes.add(name) : this.classes.delete(name),
  };

  getBoundingClientRect() { return { left: 0, width: 100 }; }
  setPointerCapture(id: number) { this.capturedPointers.add(id); }
  releasePointerCapture(id: number) { this.capturedPointers.delete(id); }
  hasPointerCapture(id: number) { return this.capturedPointers.has(id); }
}

function pointerDown(target: EventTarget, pointerId: number, clientX = 20): void {
  target.dispatchEvent(Object.assign(new Event('pointerdown', { cancelable: true }), { pointerId, clientX }));
}

function setup() {
  vi.useFakeTimers();
  const mockWindow = Object.assign(new EventTarget(), {
    location: { search: '' },
    innerWidth: 600,
    innerHeight: 800,
    matchMedia: () => ({ matches: true }),
    setTimeout: globalThis.setTimeout,
    clearTimeout: globalThis.clearTimeout,
  });
  const ids = [
    'touch-gamepad', 'mobile-quickbar', 'touch-dpad-zone', 'btn-touch-left', 'btn-touch-right',
    'btn-touch-down', 'btn-touch-pogo', 'btn-touch-attack', 'btn-touch-jump', 'btn-touch-dash',
    'btn-touch-interact', 'btn-touch-ult', 'btn-mob-swap', 'btn-mob-eat', 'btn-mob-journal',
    'btn-mob-home', 'btn-mob-pause', 'btn-mob-mute', 'btn-mob-fs', 'rotate-hint',
  ];
  const elements = Object.fromEntries(ids.map((id) => [id, new MockElement()]));
  const body = new MockElement();
  vi.stubGlobal('window', mockWindow);
  vi.stubGlobal('document', { body, getElementById: (id: string) => elements[id] ?? null });

  const input = new InputManager(new EventTarget() as HTMLCanvasElement);
  const listeners = [mockWindow, ...Object.values(elements)].map((target) => ({
    add: vi.spyOn(target, 'addEventListener'),
    remove: vi.spyOn(target, 'removeEventListener'),
  }));
  const unlock = vi.fn();
  const controller = new TouchControlsController(input, unlock, vi.fn(), vi.fn());
  return { controller, mockWindow, body, elements, input, unlock, listeners };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('TouchControlsController.resetInputs', () => {
  it('releases active touches and pending taps while keeping the controls usable', () => {
    const { controller, elements, input } = setup();
    const dpad = elements['touch-dpad-zone'];
    const jump = elements['btn-touch-jump'];
    const pogo = elements['btn-touch-pogo'];
    const pause = elements['btn-mob-pause'];
    controller.syncWithState(startNewGame(0, false));
    pointerDown(dpad, 1);
    pointerDown(jump, 2);
    pointerDown(pogo, 3);
    pointerDown(pause, 4);

    controller.resetInputs();
    expect(controller.isEnabled()).toBe(true);
    expect(dpad.hasPointerCapture(1)).toBe(false);
    expect(jump.hasPointerCapture(2)).toBe(false);
    for (const element of [elements['btn-touch-left'], jump, pogo, pause]) {
      expect(element.classList.contains('pressed')).toBe(false);
    }
    expect(vi.getTimerCount()).toBe(0);
    dpad.dispatchEvent(Object.assign(new Event('pointermove'), { pointerId: 1, clientX: 80 }));
    expect(input.poll()).toMatchObject({
      left: false, right: false, jumpHeld: false, jumpPressed: false, downHeld: false,
      downPressed: false, attackPressed: false, pausePressed: false,
    });

    pointerDown(dpad, 5, 80);
    pointerDown(pause, 6);
    expect(input.poll()).toMatchObject({ right: true, pausePressed: true });
    controller.destroy();
  });
});

describe('TouchControlsController.destroy', () => {
  it('removes each window and element listener once using its registered callback', () => {
    const { controller, mockWindow, body, elements, unlock, listeners } = setup();
    const [windowListeners] = listeners;
    expect(windowListeners.add.mock.calls.map(([type]) => type)).toEqual(['resize', 'orientationchange', 'touchstart']);
    expect(body.classList.contains('mobile-portrait')).toBe(true);
    mockWindow.dispatchEvent(new Event('touchstart'));
    expect(unlock).toHaveBeenCalledOnce();

    controller.destroy();
    controller.destroy();
    for (const { add, remove } of listeners) expect(remove.mock.calls).toEqual(add.mock.calls);
    const toggleLayoutClass = vi.spyOn(body.classList, 'toggle');
    mockWindow.dispatchEvent(new Event('resize'));
    mockWindow.dispatchEvent(new Event('orientationchange'));
    mockWindow.dispatchEvent(new Event('touchstart'));
    pointerDown(elements['btn-touch-attack'], 1);
    pointerDown(elements['rotate-hint'], 2);
    expect(unlock).toHaveBeenCalledOnce();
    expect(toggleLayoutClass).not.toHaveBeenCalled();
    expect(elements['rotate-hint'].classList.contains('dismissed')).toBe(false);
    expect(controller.isEnabled()).toBe(false);
  });

  it('releases captured pointers and clears held inputs, queued taps, and timers', () => {
    const { controller, elements, body, input } = setup();
    const dpad = elements['touch-dpad-zone'];
    const jump = elements['btn-touch-jump'];
    const pogo = elements['btn-touch-pogo'];
    const swap = elements['btn-mob-swap'];
    controller.syncWithState(startNewGame(0, false));
    pointerDown(dpad, 1);
    pointerDown(jump, 2);
    pointerDown(pogo, 3);
    pointerDown(swap, 4);
    expect(dpad.hasPointerCapture(1)).toBe(true);
    expect(jump.hasPointerCapture(2)).toBe(true);
    expect(vi.getTimerCount()).toBe(2);

    controller.destroy();
    expect(dpad.hasPointerCapture(1)).toBe(false);
    expect(jump.hasPointerCapture(2)).toBe(false);
    for (const element of [elements['btn-touch-left'], jump, pogo, swap]) {
      expect(element.classList.contains('pressed')).toBe(false);
    }
    expect(body.classList.contains('mobile-mode')).toBe(false);
    expect(body.classList.contains('mobile-portrait')).toBe(false);
    expect(elements['touch-gamepad'].classList.contains('active')).toBe(false);
    expect(elements['mobile-quickbar'].classList.contains('active')).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
    expect(input.poll()).toMatchObject({
      left: false, right: false, jumpHeld: false, jumpPressed: false, downHeld: false,
      downPressed: false, attackPressed: false, switchWeaponPressed: false,
    });
  });
});
