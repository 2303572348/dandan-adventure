import { TRIALS } from './trialCourses';

// Simulation ticks are exact at 60 Hz. A negative pose means facing left.
export type GhostPoint = [tick: number, x: number, y: number, pose: number];
export interface TrialRecord {
  ticks: number;
  splits: number[];
  ghost: GhostPoint[];
}

export const GHOST_LIMIT = 1800;
export const trialKey = (course: number) => `dandan_chase_v1_${TRIALS[course].biome}`;

export function formatTime(ticks: number): string {
  const cents = Math.round(ticks * 100 / 60);
  const minutes = Math.floor(cents / 6000);
  const whole = Math.floor(cents / 100) % 60;
  return `${minutes ? `${minutes}:` : ''}${String(whole).padStart(2, '0')}.${String(cents % 100).padStart(2, '0')}`;
}

export function trialMedal(course: number, ticks: number) {
  const index = TRIALS[course].medals.findIndex(t => ticks <= t * 60);
  return index < 0 ? '完赛' : ['金牌', '银牌', '铜牌'][index];
}

function validSplits(course: number, value: unknown): value is TrialRecord {
  if (!value || typeof value !== 'object' || !TRIALS[course]) return false;
  const { ticks, splits } = value as Partial<TrialRecord>;
  return typeof ticks === 'number' && Number.isSafeInteger(ticks) && ticks > 0 &&
    Array.isArray(splits) && splits.length === TRIALS[course].bells.length &&
    splits.every((t, i) => Number.isSafeInteger(t) && t > (i ? splits[i - 1] : 0)) &&
    splits[splits.length - 1] === ticks;
}

function validGhost(points: GhostPoint[], ticks: number) {
  return Array.isArray(points) && points.length <= GHOST_LIMIT &&
    points.every((pt, i) => Array.isArray(pt) && pt.length === 4 && pt.every(Number.isSafeInteger) &&
      pt[0] > (i ? points[i-1][0] : -1) && pt[0] <= ticks &&
      pt[1] >= 0 && pt[1] < 3000 && pt[2] > -500 && pt[2] <= 360 && Math.abs(pt[3]) >= 1 && Math.abs(pt[3]) <= 13);
}

type Slot = Pick<Storage, 'getItem' | 'setItem'>;

export function readTrialRecord(course: number, storage?: Slot): TrialRecord | null {
  try {
    const raw = (storage ?? localStorage).getItem(trialKey(course));
    if (!raw || raw.length > 150_000) return null;
    const data: unknown = JSON.parse(raw);
    if (!validSplits(course, data)) return null;
    // Even if a browser damaged the replay, the time is still independently useful.
    return { ticks: data.ticks, splits: data.splits, ghost: validGhost(data.ghost, data.ticks) ? data.ghost : [] };
  } catch { return null; }
}

export function submitTrial(course: number, run: TrialRecord, storage?: Slot) {
  // Read again at the finish. A faster run in a neighbouring tab takes priority.
  const previous = readTrialRecord(course, storage);
  if (!validSplits(course, run) || (previous && previous.ticks <= run.ticks)) {
    return { previous, improved: false, saved: false };
  }
  const target = trialKey(course);
  const result = { ticks: run.ticks, splits: run.splits, ghost: validGhost(run.ghost, run.ticks) ? run.ghost : [] };
  try {
    (storage ?? localStorage).setItem(target, JSON.stringify(result));
    return { previous, improved: true, saved: true };
  } catch {
    // A quota limit shouldn't cost the player a record. Retry without positions.
    try {
      (storage ?? localStorage).setItem(target, JSON.stringify({ ...result, ghost: [] }));
      return { previous, improved: true, saved: true };
    } catch { return { previous, improved: true, saved: false }; }
  }
}

/** Linear interpolation is just for the translucent reference runner.
 * A skipped interval is a two-second rescue, never a sprint backwards. */
export function sampleGhost(track: GhostPoint[], tick: number): GhostPoint | null {
  if (!track.length || tick < track[0][0] || tick > track[track.length - 1][0]) return null;
  let a = 0;
  let b = track.length - 1;
  while (b - a > 1) {
    const mid = (a + b) >>> 1;
    if (track[mid][0] <= tick) a = mid;
    else b = mid;
  }
  const first = track[a], last = track[b];
  if (tick === last[0]) return last;
  if (last[0] - first[0] > 10) return first;
  const f = (tick - first[0]) / (last[0] - first[0]);
  return [tick, first[1] + (last[1] - first[1]) * f, first[2] + (last[2] - first[2]) * f, first[3]];
}
