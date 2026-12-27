// Test only the browser clock. The real page owns every frame and input.
export async function useReplayClock(page, seed) {
  await page.addInitScript(runSeed => {
    let id = 0, frame = -1;
    let callbacks = new Map();
    window.requestAnimationFrame = callback => { callbacks.set(++id, callback); return id; };
    window.cancelAnimationFrame = token => callbacks.delete(token);
    window.advanceForQA = end => {
      while (frame < end) {
        frame++;
        // Reset visual randomness too. Particle counts or screen shake in a
        // preceding frame cannot feed back into the next gameplay roll.
        let n = Math.imul(runSeed + 1, 1103515245) ^ Math.imul(frame, 2654435761);
        Math.random = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
        const batch = callbacks;
        callbacks = new Map();
        for (const callback of batch.values()) callback(1000 + frame * (1000 / 60));
      }
      return frame;
    };
  }, seed);
}
