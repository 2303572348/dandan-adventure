/** One simulation tick per 1/60 second. Polling inside the tick keeps short
 * taps intact on fast displays. Slow frames reuse held input, never edges. */
export class SimulationClock {
  private last?: number;
  private remainder = 0;
  static readonly hz = 60;
  static readonly maxSteps = 5;

  reset() {
    this.last = undefined;
    this.remainder = 0;
  }

  run(nowMs: number, tick: (dt: number) => void) {
    if (!Number.isFinite(nowMs)) return 0;
    const frames = this.last === undefined ? 1 : Math.max(0, nowMs - this.last) * SimulationClock.hz / 1000;
    this.last = nowMs;
    this.remainder += Math.min(frames, SimulationClock.maxSteps);
    let steps = 0;
    while (this.remainder >= 1 - 1e-7 && steps < SimulationClock.maxSteps) {
      this.remainder = Math.max(0, this.remainder - 1);
      tick(1 / SimulationClock.hz);
      steps++;
    }
    return steps;
  }
}
