import { afterEach, describe, expect, it, vi } from 'vitest';
import { SimulationClock } from '../src/game/simulationClock';
import { InputManager } from '../src/input/inputManager';
import { readPreferences, savePreferences } from '../src/ui/preferences';

afterEach(() => vi.unstubAllGlobals());

describe('固定模拟步长', () => {
  it.each([30, 60, 90, 120, 144, 165, 240])('%i Hz 下十秒内精确模拟 600 步', (hz) => {
    const clock = new SimulationClock();
    clock.run(0, () => {});
    let simulated = 0;
    for (let n = 1; n <= hz * 10; n++) clock.run(n * 1000 / hz, dt => simulated += dt);
    expect(simulated).toBeCloseTo(10, 8);
  });
  it('切回窗口后放弃积压的模拟时间', () => {
    const clock = new SimulationClock();
    const tick = vi.fn();
    clock.run(0, tick);
    expect(clock.run(12_000, tick)).toBe(5);
    expect(clock.run(12_001, tick)).toBe(0);
    clock.reset();
    expect(clock.run(24_000, tick)).toBe(1);
  });
  it('两次高刷回调之间的触屏短按只触发一次，鼠标松开后不再连续攻击', () => {
    vi.stubGlobal('window', new EventTarget());
    const canvas = Object.assign(new EventTarget(), {
      getBoundingClientRect: () => ({ top: 0, left: 0, width: 1280, height: 720 }),
    });
    const input = new InputManager(canvas as unknown as HTMLCanvasElement);
    const clock = new SimulationClock();
    const taps: boolean[] = [];
    const tick = () => taps.push(input.poll().attackPressed);
    clock.run(0, tick);
    input.setVirtualHeld('attack', true);
    clock.run(7, tick);
    input.setVirtualHeld('attack', false);
    clock.run(14, tick);
    clock.run(34, tick);
    expect(taps).toEqual([false, true, false]);
    canvas.dispatchEvent(Object.assign(new Event('pointerdown'), { pointerType: 'mouse', button: 0, clientX: 11, clientY: 9 }));
    expect(input.poll()).toMatchObject({ attackPressed: true, attackHeld: true });
    expect(input.poll()).toMatchObject({ attackPressed: false, attackHeld: true });
    window.dispatchEvent(Object.assign(new Event('pointerup'), { pointerType: 'mouse', buttons: 0 }));
    expect(input.poll().attackHeld).toBe(false);
    input.dispose();
  });
});

describe('选项存储', () => {
  it('从系统获取减少动效偏好，修正损坏的音量并记住新设置', () => {
    let raw = '{"music":155,"effects":-10,"quickText":"yes"}';
    vi.stubGlobal('window', {
      matchMedia: (query: string) => ({ matches: query.includes('reduced-motion') }),
      localStorage: { getItem: () => raw, setItem: (_key: string, value: string) => { raw = value; } },
    });
    const prefs = readPreferences();
    expect(prefs).toMatchObject({ music: 100, effects: 0, quickText: false, reducedMotion: true });
    prefs.music = 25;
    prefs.reducedMotion = false;
    expect(savePreferences(prefs)).toBe(true);
    expect(readPreferences()).toEqual(prefs);
  });
});
