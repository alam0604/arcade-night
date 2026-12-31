/** Simple autoplayers. Used by the tests to play full games headlessly and to calibrate scoring pars. */
import type { BaseGame } from '../engine/base';
import { COLS, ROWS, cellsOf, fits, fullRows, type Grid } from './blockverse';
import { DX, DY, GH, GW, isReverse, wrap, type Dir } from './serpent';
import { planShot } from './carrom';
import { segDist } from './slice';
import { BIRD_X, solidIn } from './wings';

const hold = (g: any, a: string, on: boolean) => g.action(a, on);
export const BOTS: Record<string, (g: any) => void> = {
  invaders(g) {
    hold(g, 'fire', true);
    let danger = 0; for (const s of g.foeShots) if (s.on && s.y < g.py && g.py - s.y < 170 && Math.abs(s.x + s.vx * 0.3 - g.px) < 26) danger += s.x + s.vx * 0.3 > g.px ? -1 : 1;
    const foe = g.boss ?? g.enemies.filter((e: any) => e.on && e.y > 0).sort((a: any, b: any) => Math.abs(a.x - g.px) - b.y * 0.2 - Math.abs(b.x - g.px) + a.y * -0.2)[0], drop = g.drops.find((d: any) => d.on && d.y > 350);
    const dx = danger ? danger * 60 : (drop?.x ?? foe?.x ?? 270) - g.px; hold(g, 'left', dx < -8); hold(g, 'right', dx > 8);
    if (g.nova > 0 && g.foeShots.filter((s: any) => s.on && Math.abs(s.x - g.px) < 60 && g.py - s.y < 130 && s.y < g.py).length > 3) g.useNova();
  },
  blockverse(g) {
    if (g.clearT > 0) return; let best = { v: -1e9, rot: 0, x: 0 };
    for (let rot = 0; rot < 4; rot++) for (let x = -2; x < COLS; x++) {
      if (!fits(g.grid, g.p, rot, x, g.y)) continue; let y = g.y; while (fits(g.grid, g.p, rot, x, y + 1)) y++;
      const t: Grid = g.grid.slice(); for (const [cx, cy] of cellsOf(g.p, rot)) if (y + cy >= 0) t[(y + cy) * COLS + x + cx] = 1;
      let holes = 0, sum = 0, bump = 0, last = -1; for (let c = 0; c < COLS; c++) { let top = ROWS; for (let r = 0; r < ROWS; r++) { if (t[r * COLS + c]) { if (top === ROWS) top = r; } else if (top < ROWS) holes++; } const h = ROWS - top; sum += h; if (last >= 0) bump += Math.abs(h - last); last = h; }
      const v = fullRows(t).length * 0.76 - sum * 0.51 - holes * 0.76 * 2 - bump * 0.18; if (v > best.v) best = { v, rot, x };
    }
    if (g.rot !== best.rot) g.turn(1); else if (g.x < best.x) { if (!g.move(1)) g.hardDrop(); } else if (g.x > best.x) { if (!g.move(-1)) g.hardDrop(); } else g.hardDrop();
  },
  serpent(g) {
    if (g.turns.length) return; const h = g.body[0], food = g.items.find((i: any) => i.kind === 'orb'); if (!food) return;
    const bad = (p: any) => g.blocked(p) || g.body.some((b: any, i: number) => i < g.body.length - 1 && b.x === p.x && b.y === p.y) || g.jellies.some((j: any) => Math.abs(j.x - p.x) + Math.abs(j.y - p.y) < 2);
    const key = (p: any) => p.y * GW + p.x, seen = new Map<number, Dir>(), q: any[] = []; const step = (p: any, d: Dir) => { const n = { x: p.x + DX[d], y: p.y + DY[d] }; return g.walls.edge ? n : wrap(n); };
    for (const d of [0, 1, 2, 3] as Dir[]) { if (isReverse(g.dir, d)) continue; const n = step(h, d); if (!bad(n) && !seen.has(key(n))) { seen.set(key(n), d); q.push(n); } }
    let pick: Dir | null = q.length ? seen.get(key(q[0]))! : null; for (let i = 0; i < q.length && i < GW * GH; i++) { const p = q[i]; if (p.x === food.x && p.y === food.y) { pick = seen.get(key(p))!; break; } for (const d of [0, 1, 2, 3] as Dir[]) { const n = step(p, d); if (!bad(n) && !seen.has(key(n))) { seen.set(key(n), seen.get(key(p))!); q.push(n); } } }
    if (pick !== null) g.steer(pick);
  },
  carrom(g) { if (g.phase !== 'place') return; const p = planShot(g.discs, g.match, g.env.rng, 0.03); g.striker.x = p.x; g.angle = p.angle; if (!g.strike(p.power)) { for (let x = 110; x <= 430; x += 8) { g.striker.x = x; if (g.placeOk) break; } g.strike(0.7); } },
  slice(g) {
    const foes = g.fruit.filter((f: any) => f.on && f.wait <= 0 && f.y < g.h - 60 && f.vy > -420), stones = foes.filter((f: any) => f.kind === 'stone'), t = foes.filter((f: any) => f.kind !== 'stone').sort((a: any, b: any) => b.y - a.y)[0];
    if (!t) { if (g.cutting) g.pointer('up', g.cx, g.cy); return; } const a = g.env.rng() * 6.28, x0 = t.x - Math.cos(a) * 80, y0 = t.y - Math.sin(a) * 80, x1 = t.x + Math.cos(a) * 60, y1 = t.y + Math.sin(a) * 60; if (stones.some((s: any) => segDist(s.x, s.y, x0, y0, x1, y1) < 50)) return; if (g.env.rng() < 0.45) return; g.pointer('down', x0, y0); g.pointer('move', x1, y1); g.pointer('up', x1, y1);
  },
  wings(g) {
    if (!g.started) return g.flap(); const bx = g.dist + BIRD_X, next = g.gates.filter((q: any) => q.on && q.x + q.w / 2 > bx - 20).sort((a: any, b: any) => a.x - b.x), sc = next.find((q: any) => q.kind === 'screen' && q.x - bx < 150); if (sc && solidIn(sc.realm, g.spirit)) g.shift();
    const n = next.find((q: any) => q.kind !== 'screen' && solidIn(q.realm, g.spirit)), goal = n && n.x - bx < 330 ? g.gateY(n) + n.size * 0.24 : 300; if (g.y > goal && g.vy > -60) g.flap();
  },
  prism(g) { if (g.balls.some((b: any) => b.stuck)) g.launch(); const b = g.balls.filter((q: any) => q.vy > 0).sort((a: any, c: any) => c.y - a.y)[0]; const d = g.drops.find((q: any) => q.on && q.y > 500), x = b ? b.x + (g.env.rng() - 0.5) * g.pw * 0.5 : d?.x ?? 270; g.pointer('move', x, 0); },
};
export type Bot = (g: BaseGame) => void;
