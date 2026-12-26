import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createDefaultSaveData,
  loadSaveData,
  loadScreenShakeEnabled,
  persistSaveData,
  persistScreenShakeEnabled,
  setStorageFailureHandler,
} from '../src/game/saveSystem';

const storageKey = 'dandan_adventure_save_v5';

function mockSaveSlot(raw: string | null = null) {
  const storage = {
    getItem: vi.fn(() => raw),
    setItem: vi.fn((_key: string, value: string) => { raw = value; }),
  };
  vi.stubGlobal('window', { localStorage: storage });
  return { storage, read: () => raw, replace: (value: string | null) => { raw = value; } };
}

function watchStorageFailures() {
  const onFailure = vi.fn();
  setStorageFailureHandler(onFailure);
  return onFailure;
}

afterEach(() => {
  setStorageFailureHandler();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Progress storage failures', () => {
  it.each(['', '{', 'null', '[]', '{"loadout":null}', '{"stats":{"totalKills":"many"}}', '{"chimes":[0,0]}', '{"chimes":[18]}', '{"chimes":"yes"}'])(
    'reports corrupt progress for %j and preserves the original', (raw) => {
      const storage = { getItem: vi.fn(() => raw), setItem: vi.fn() };
      vi.stubGlobal('window', { localStorage: storage });
      const onFailure = watchStorageFailures();

      const temporary = loadSaveData();
      expect(temporary).toEqual(createDefaultSaveData());
      expect(onFailure).toHaveBeenCalledExactlyOnceWith('save-corrupt');
      persistSaveData(temporary);
      expect(storage.setItem).not.toHaveBeenCalled();
    }
  );

  it('accepts a partial save and fills in later fields', () => {
    const raw = JSON.stringify({ coins: 123, weaponLevels: { sword: 2 }, stats: { totalKills: 12 } });
    vi.stubGlobal('window', { localStorage: { getItem: () => raw } });
    const onFailure = watchStorageFailures();

    expect(loadSaveData()).toMatchObject({
      coins: 123, chimes: [], weaponLevels: { sword: 2, hammer: 1 }, stats: { totalKills: 12, bossRushBestTime: null },
    });
    expect(onFailure).not.toHaveBeenCalled();
  });

  it('preserves corrupt progress even when the checkpoint field is also invalid', () => {
    const raw = JSON.stringify({ loadout: null, campfireCheckpoint: { levelIndex: -1, tileX: 0, tileY: 0 } });
    const storage = { getItem: vi.fn(() => raw), setItem: vi.fn() };
    vi.stubGlobal('window', { localStorage: storage });
    const onFailure = watchStorageFailures();

    persistSaveData(loadSaveData());

    expect(onFailure).toHaveBeenCalledExactlyOnceWith('save-corrupt');
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('reports a disabled localStorage getter without throwing', () => {
    vi.useFakeTimers();
    const onFailure = watchStorageFailures();
    vi.stubGlobal('window', {
      get localStorage() { throw new DOMException('Storage denied', 'SecurityError'); },
    });
    expect(loadSaveData()).toEqual(createDefaultSaveData());
    expect(loadScreenShakeEnabled()).toBe(true);
    persistSaveData(createDefaultSaveData());
    persistScreenShakeEnabled(false);
    expect(onFailure.mock.calls).toEqual([['save-read'], ['save-write'], ['shake-write']]);
  });

  it('reports a failed read and keeps the temporary save from overwriting the slot', () => {
    const storage = {
      getItem: vi.fn(() => { throw new DOMException('Read denied', 'SecurityError'); }),
      setItem: vi.fn(),
    };
    const onFailure = watchStorageFailures();
    vi.stubGlobal('window', { localStorage: storage });

    persistSaveData(loadSaveData());
    expect(onFailure).toHaveBeenCalledExactlyOnceWith('save-read');
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('retries a failed write without a new save request and preserves the requested snapshot', () => {
    vi.useFakeTimers();
    const { storage, read } = mockSaveSlot();
    const onFailure = watchStorageFailures();
    storage.setItem.mockImplementationOnce(() => { throw new DOMException('Full', 'QuotaExceededError'); });

    const save = loadSaveData();
    save.coins = 80;
    persistSaveData(save);
    save.coins = 90;
    expect(read()).toBeNull();
    expect(onFailure).toHaveBeenCalledExactlyOnceWith('save-write');

    vi.runOnlyPendingTimers();
    expect(storage.setItem).toHaveBeenCalledTimes(2);
    expect(loadSaveData().coins).toBe(80);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('replaces a pending retry with a newer successful write from the same save', () => {
    vi.useFakeTimers();
    const { storage } = mockSaveSlot();
    storage.setItem.mockImplementationOnce(() => { throw new DOMException('Full', 'QuotaExceededError'); });
    const save = loadSaveData();
    save.coins = 80;
    persistSaveData(save);
    save.coins = 90;
    persistSaveData(save);

    vi.runOnlyPendingTimers();
    expect(storage.setItem).toHaveBeenCalledTimes(2);
    expect(storage.setItem).toHaveBeenLastCalledWith(storageKey, JSON.stringify(save));
    expect(loadSaveData().coins).toBe(90);
  });

  it('checks the slot again before retrying and preserves a newer save from another tab', () => {
    vi.useFakeTimers();
    const { storage, replace, read } = mockSaveSlot(JSON.stringify({ coins: 80 }));
    const onFailure = watchStorageFailures();
    storage.setItem.mockImplementationOnce(() => { throw new DOMException('Full', 'QuotaExceededError'); });
    const save = loadSaveData();
    save.coins = 95;
    persistSaveData(save);
    const newer = JSON.stringify({ coins: 125 });
    replace(newer);

    vi.runOnlyPendingTimers();
    expect(read()).toBe(newer);
    expect(storage.setItem).toHaveBeenCalledTimes(1);
    expect(onFailure.mock.calls).toEqual([['save-write'], ['save-conflict']]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each([JSON.stringify({ coins: 125 }), '{broken'])(
    'preserves a slot filled after loading it empty (%j)', (raw) => {
      const { storage, replace, read } = mockSaveSlot();
      const onFailure = watchStorageFailures();
      const save = loadSaveData();
      replace(raw);

      persistSaveData(save);
      expect(read()).toBe(raw);
      expect(storage.setItem).not.toHaveBeenCalled();
      expect(onFailure).toHaveBeenCalledExactlyOnceWith('save-conflict');
    }
  );

  it('blocks a corrupt snapshot from overwriting the original good save', () => {
    const original = JSON.stringify({ coins: 125 });
    const { storage, read } = mockSaveSlot(original);
    const onFailure = watchStorageFailures();
    const save = loadSaveData();
    save.coins = NaN;

    persistSaveData(save);
    expect(read()).toBe(original);
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(onFailure).toHaveBeenCalledExactlyOnceWith('save-invalid');
  });

  it('waits to write when the slot cannot be read just before saving', () => {
    vi.useFakeTimers();
    const { storage, read } = mockSaveSlot(JSON.stringify({ coins: 80 }));
    const onFailure = watchStorageFailures();
    const save = loadSaveData();
    storage.getItem.mockImplementationOnce(() => { throw new DOMException('Read denied', 'SecurityError'); });

    save.coins = 95;
    persistSaveData(save);
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(onFailure).toHaveBeenCalledExactlyOnceWith('save-write');

    vi.runOnlyPendingTimers();
    expect(read()).toBe(JSON.stringify(save));
  });
});
