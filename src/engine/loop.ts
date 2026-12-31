/** Fixed-timestep accumulator driven by requestAnimationFrame. */
export const STEP = 1 / 120;

export class Loop {
  private raf = 0;
  private last = 0;
  private acc = 0;
  running = false;
  /** Smoothed frame time in ms, used to lower effects on slow devices. */
  frameMs = 16;
  constructor(private step: (dt: number) => void, private draw: () => void) {}
  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.acc = 0;
    this.raf = requestAnimationFrame(this.tick);
  }
  stop() { this.running = false; cancelAnimationFrame(this.raf); }
  private tick = (now: number) => {
    if (!this.running) return;
    const ms = now - this.last;
    this.last = now;
    this.frameMs += (Math.min(ms, 100) - this.frameMs) * 0.05;
    this.acc += Math.max(0, Math.min(ms / 1000, 0.1)); // never try to catch up more than 100 ms
    while (this.acc >= STEP && this.running) { this.step(STEP); this.acc -= STEP; }
    this.draw();
    if (this.running) this.raf = requestAnimationFrame(this.tick);
  };
}
