/** Pooled particles: a fixed array recycled in a ring, so nothing is allocated during play. */
interface P { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; g: number }

export class Particles {
  private pool: P[];
  private next = 0;
  /** When a 3D world is attached, bursts go there instead of the flat pool. */
  sink: ((x: number, y: number, n: number, color: string, speed: number, life: number, size: number) => void) | null = null;
  constructor(private cap = 500, public quality = 1) {
    this.pool = Array.from({ length: cap }, () => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 2, color: '#fff', g: 0 }));
  }
  emit(x: number, y: number, vx: number, vy: number, life: number, size: number, color: string, g = 0) {
    const p = this.pool[this.next];
    this.next = (this.next + 1) % this.cap;
    p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.life = p.max = life; p.size = size; p.color = color; p.g = g;
  }
  burst(x: number, y: number, n: number, color: string, speed = 180, life = 0.6, size = 4, g = 0) {
    const count = Math.max(2, Math.round(n * this.quality));
    if (this.sink) { this.sink(x, y, Math.min(count, 40), color, speed, life, size); return; }
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, s = speed * (0.3 + Math.random() * 0.7);
      this.emit(x, y, Math.cos(a) * s, Math.sin(a) * s, life * (0.5 + Math.random() * 0.5), size * (0.5 + Math.random() * 0.7), color, g);
    }
  }
  update(dt: number) {
    const drag = Math.pow(0.2, dt);
    for (const p of this.pool) {
      if (p.life <= 0) continue;
      p.life -= dt; p.vy += p.g * dt; p.vx *= drag; p.vy *= p.g ? 1 : drag;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
  }
  draw(c: CanvasRenderingContext2D) {
    for (const p of this.pool) {
      if (p.life <= 0) continue;
      const t = p.life / p.max, s = Math.max(1, p.size * t);
      c.globalAlpha = Math.min(1, t * 1.6);
      c.fillStyle = p.color;
      c.fillRect(p.x - s / 2, p.y - s / 2, s, s);
    }
    c.globalAlpha = 1;
  }
  get active() { return this.pool.reduce((n, p) => n + (p.life > 0 ? 1 : 0), 0); }
}
