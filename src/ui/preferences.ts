export type Preferences = {
  muted: boolean;
  music: number;
  effects: number;
  reducedMotion: boolean;
  holdAttack: boolean;
  quickText: boolean;
  compactMap: boolean;
  trialGhost: boolean;
};

export const SETTINGS_KEY = 'dandan_options_v1';

export function readPreferences(): Preferences {
  const defaults: Preferences = {
    music: 65, effects: 75, muted: false,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    holdAttack: true, quickText: false, compactMap: true, trialGhost: true,
  };
  try {
    const data = JSON.parse(window.localStorage?.getItem(SETTINGS_KEY) ?? '{}');
    for (const key of ['muted', 'reducedMotion', 'holdAttack', 'quickText', 'compactMap', 'trialGhost'] as const) {
      if (typeof data?.[key] === 'boolean') defaults[key] = data[key];
    }
    for (const key of ['music', 'effects'] as const) {
      if (Number.isFinite(data?.[key])) defaults[key] = Math.round(Math.min(100, Math.max(0, data[key])));
    }
  } catch { /* The game can still run without persistent settings. */ }
  return defaults;
}

export function savePreferences(prefs: Preferences): boolean {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(prefs));
    return true;
  } catch {
    return false;
  }
}
