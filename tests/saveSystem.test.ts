import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createDefaultSaveData,
  loadSaveData,
  loadScreenShakeEnabled,
  persistSaveData,
  persistScreenShakeEnabled,
  setStorageFailureHandler,
} from '../src/game/saveSystem';

function watchStorageFailures() {
  const onFailure = vi.fn();
  setStorageFailureHandler(onFailure);
  return onFailure;
}

afterEach(() => {
  setStorageFailureHandler();
  vi.unstubAllGlobals();
});

describe('Progress storage failures', () => {
  it.each(['', '{', 'null', '[]', '{"loadout":null}', '{"stats":{"totalKills":"many"}}'])(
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
      coins: 123, weaponLevels: { sword: 2, hammer: 1 }, stats: { totalKills: 12, bossRushBestTime: null },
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

  it('reports quota failures and can save again once the write succeeds', () => {
    const storage = {
      getItem: () => null,
      setItem: vi.fn().mockImplementationOnce(() => { throw new DOMException('Full', 'QuotaExceededError'); }),
    };
    const onFailure = watchStorageFailures();
    vi.stubGlobal('window', { localStorage: storage });

    const save = loadSaveData();
    expect(onFailure).not.toHaveBeenCalled();
    persistSaveData(save);
    save.coins += 1;
    persistSaveData(save);
    expect(onFailure).toHaveBeenCalledExactlyOnceWith('save-write');
    expect(storage.setItem).toHaveBeenLastCalledWith('dandan_adventure_save_v5', JSON.stringify(save));
  });
});
