export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Axis-aligned boxes given by centre and half size. */
export const boxHit = (ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number) =>
  Math.abs(ax - bx) < aw + bw && Math.abs(ay - by) < ah + bh;

export const circleHit = (ax: number, ay: number, ar: number, bx: number, by: number, br: number) => {
  const dx = ax - bx, dy = ay - by, r = ar + br;
  return dx * dx + dy * dy < r * r;
};

/** Circle against a rectangle (top-left + size). Returns the push-out normal and depth, or null. */
export function circleRect(cx: number, cy: number, r: number, x: number, y: number, w: number, h: number) {
  const nx = clamp(cx, x, x + w), ny = clamp(cy, y, y + h);
  const dx = cx - nx, dy = cy - ny, d2 = dx * dx + dy * dy;
  if (d2 >= r * r) return null;
  if (d2 > 1e-9) {
    const d = Math.sqrt(d2);
    return { nx: dx / d, ny: dy / d, depth: r - d };
  }
  // Centre is inside the box: leave by the nearest side.
  const l = cx - x, rt = x + w - cx, t = cy - y, b = y + h - cy, m = Math.min(l, rt, t, b);
  if (m === l) return { nx: -1, ny: 0, depth: l + r };
  if (m === rt) return { nx: 1, ny: 0, depth: rt + r };
  if (m === t) return { nx: 0, ny: -1, depth: t + r };
  return { nx: 0, ny: 1, depth: b + r };
}

export interface Body { x: number; y: number; vx: number; vy: number; r: number; m: number }

/** Elastic-ish impulse between two discs, with positional correction. Returns impact speed, 0 when apart. */
export function collideDiscs(a: Body, b: Body, restitution: number) {
  const dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r, d2 = dx * dx + dy * dy;
  if (d2 >= min * min) return 0;
  const d = Math.sqrt(d2) || 1e-6, nx = dx / d, ny = dy / d, total = a.m + b.m, over = min - d;
  a.x -= nx * over * (b.m / total); a.y -= ny * over * (b.m / total);
  b.x += nx * over * (a.m / total); b.y += ny * over * (a.m / total);
  const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (rel <= 0) return 0;
  const j = ((1 + restitution) * rel) / (1 / a.m + 1 / b.m);
  a.vx -= (j / a.m) * nx; a.vy -= (j / a.m) * ny;
  b.vx += (j / b.m) * nx; b.vy += (j / b.m) * ny;
  return rel;
}
