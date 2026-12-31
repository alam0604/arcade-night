/** Small animated scenes for cards. Hand-drawn stand-ins, so browsing never downloads a game module. */
import type { GameId } from '../data/games';
import { drawSprite } from '../games/sprites';
type C = CanvasRenderingContext2D;
const bg = (c: C, w: number, h: number, a: string, b: string) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, w, h); };
export const PREVIEW: Record<GameId, (c: C, w: number, h: number, t: number) => void> = {
  invaders(c, w, h, t) {
    bg(c, w, h, '#0a0626', '#46127c'); const u = Math.min(w, h) / 9;
    for (let i = 0; i < 40; i++) { c.fillStyle = i % 4 ? '#8f7bea' : '#3df0ff'; c.fillRect((i * 137) % w, (i * 71 + t * (20 + (i % 5) * 14)) % h, 2, 5); }
    for (let i = 0; i < 26; i++) { const bh = h * (0.16 + ((i * 53) % 40) / 200); c.fillStyle = '#1a0a3f'; c.fillRect((i * w) / 26, h - bh, w / 26 + 1, bh); c.fillStyle = i % 3 ? '#ff3d9a' : '#3df0ff'; if (i % 2) c.fillRect((i * w) / 26 + 5, h - bh + 9, 3, 10); }
    const ks = ['mask', 'moth', 'kasa'] as const, cs = ['#ff3d9a', '#a06bff', '#3df0ff'], n = Math.max(3, Math.floor(w / (u * 1.7)) - 1);
    for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) if ((i + r * 3 + Math.floor(t / 1.4)) % 9) drawSprite(c, ks[r], Math.floor(t * 2) + i, w / 2 + (i - (n - 1) / 2) * u * 1.6 + Math.sin(t) * u * 0.5, h * 0.14 + r * u * 1.25, u, cs[r], '#fff');
    const x = w / 2 + Math.sin(t * 0.9) * w * 0.3; c.fillStyle = '#d8fbff'; for (let k = 0; k < 3; k++) c.fillRect(x - 2, h * 0.62 - ((t * 300 + k * 90) % (h * 0.5)), 4, 14); drawSprite(c, 'ship', 0, x, h * 0.66, u * 1.2, '#f0ecff', '#3df0ff');
  },
  carrom(c, w, h, t) {
    bg(c, w, h, '#6a2f18', '#2a0f14'); const s = Math.min(w, h) * 0.86, x0 = w / 2, y0 = h * 0.42; c.save(); c.translate(x0, y0); c.rotate(-0.12); c.fillStyle = '#4e2210'; c.fillRect(-s / 2 - 12, -s / 2 - 12, s + 24, s + 24); c.fillStyle = '#e9c185'; c.fillRect(-s / 2, -s / 2, s, s); c.strokeStyle = '#4a1810'; c.lineWidth = 2;
    for (let q = 0; q < 4; q++) { c.rotate(Math.PI / 2); c.strokeRect(-s * 0.32, s * 0.33, s * 0.64, s * 0.05); c.fillStyle = '#120605'; c.beginPath(); c.arc(s * 0.46, s * 0.46, s * 0.045, 0, 7); c.fill(); } c.beginPath(); c.arc(0, 0, s * 0.16, 0, 7); c.stroke();
    const p = (t % 3.2) / 3.2, go = Math.max(0, p - 0.3) / 0.7, e = 1 - Math.pow(1 - go, 3), r = s * 0.027; const coin = (x: number, y: number, a: string, b: string, k = r) => { c.fillStyle = a; c.beginPath(); c.arc(x, y, k, 0, 7); c.fill(); c.strokeStyle = b; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, k * 0.6, 0, 7); c.stroke(); };
    for (let i = 0; i < 18; i++) { const a = (i * Math.PI * 2) / (i < 6 ? 6 : 12), R = i < 6 ? r * 2.1 : r * 4.1, sp = go > 0.28 ? 1 + (e - 0.63) * (1.4 + (i % 5)) : 1; coin(Math.cos(a) * R * Math.max(1, sp), Math.sin(a) * R * Math.max(1, sp), i % 2 ? '#2a1a18' : '#fff6e0', i % 2 ? '#8a7470' : '#b08d50'); } coin(0, 0, '#d0202e', '#ffb3b8');
    const sy = go < 0.28 ? s * 0.355 - (go / 0.28) * s * 0.24 : s * 0.115 + (go - 0.28) * s * 0.2; coin(0, sy, '#fffdf5', '#6c4bd1', r * 1.45); c.restore();
  },
  blockverse(c, w, h, t) {
    bg(c, w, h, '#0c1238', '#331146'); c.fillStyle = '#5b1640'; c.beginPath(); c.moveTo(0, h * 0.8); c.lineTo(w, h * 0.35); c.lineTo(w, h * 0.62); c.lineTo(0, h * 1.05); c.fill();
    const s = Math.max(16, Math.min(w, h) / 11), cols = Math.ceil(w / s), C = ['#6fe9ff', '#ffe27a', '#c48bff', '#4be3a4', '#ff6b8f', '#6f8dff']; const cell = (x: number, y: number, k: string) => { c.fillStyle = k; c.fillRect(x + 1, y + 1, s - 2, s - 2); c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.moveTo(x + 1, y + 1); c.lineTo(x + s - 1, y + 1); c.lineTo(x + s / 2, y + s / 2); c.fill(); c.fillStyle = 'rgba(10,5,50,.35)'; c.beginPath(); c.moveTo(x + 1, y + s - 1); c.lineTo(x + s - 1, y + s - 1); c.lineTo(x + s / 2, y + s / 2); c.fill(); };
    for (let i = 0; i < cols; i++) for (let k = 0; k < 3 + ((i * 7) % 3); k++) cell(i * s, h - (k + 1) * s, C[(i + k * 2) % 6]);
    const sh = [[0, 0, 1, 0, 2, 0, 1, 1], [0, 0, 0, 1, 0, 2, 1, 2], [0, 0, 1, 0, 1, 1, 2, 1], [0, 0, 1, 0, 0, 1, 1, 1]]; for (let q = 0; q < Math.max(2, cols / 5); q++) { const y = ((t * 55 + q * 137) % (h + s * 4)) - s * 4, m = sh[q % 4]; for (let i = 0; i < 8; i += 2) cell(Math.floor(q * 4.6 + 1) * s + m[i] * s, Math.floor(y / (s / 2)) * (s / 2) + m[i + 1] * s, C[(q * 2 + 1) % 6]); }
  },
  serpent(c, w, h, t) {
    bg(c, w, h, '#06403c', '#041a1c'); for (let i = 0; i < 18; i++) { c.strokeStyle = 'rgba(80,240,200,.18)'; c.lineWidth = 2; for (let k = 1; k < 4; k++) { c.beginPath(); c.arc((i * 97) % w, h, 12 * k + (i % 4) * 6, Math.PI, 0); c.stroke(); } }
    c.lineCap = 'round'; c.lineJoin = 'round'; const P = (u: number): [number, number] => [w / 2 + Math.sin(u) * w * 0.36, h * 0.4 + Math.sin(u * 2) * h * 0.22]; for (const [lw, col] of [[26, '#0b6f55'], [19, '#2be8a0'], [5, '#d0ffec']] as const) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (let i = 0; i < 40; i++) c.lineTo(...P(t * 0.9 - i * 0.055)); c.stroke(); }
    const [x, y] = P(t * 0.9), [fx, fy] = P(Math.ceil((t * 0.9 + 0.1) / 0.9) * 0.9); c.fillStyle = '#e2fff3'; c.beginPath(); c.arc(x, y, 15, 0, 7); c.fill(); c.fillStyle = '#062a22'; c.fillRect(x - 6, y - 4, 4, 5); c.fillRect(x + 3, y - 4, 4, 5); c.fillStyle = '#ffd23d'; c.beginPath(); c.arc(fx, fy, 8 + Math.sin(t * 6) * 1.5, 0, 7); c.fill();
  },
  prism(c, w, h, t) {
    bg(c, w, h, '#1c0a40', '#7a1a62'); const hy = h * 0.7, g = c.createLinearGradient(0, hy - h * 0.4, 0, hy); g.addColorStop(0, '#ffb03d'); g.addColorStop(1, '#ff3d9a'); c.fillStyle = g; c.beginPath(); c.arc(w / 2, hy, h * 0.34, Math.PI, 0); c.fill(); c.fillStyle = '#5d1657'; for (let i = 0; i < 5; i++) c.fillRect(0, hy - 8 - i * h * 0.055, w, 6 - i); c.fillStyle = '#120a30'; c.fillRect(0, hy, w, h);
    c.strokeStyle = 'rgba(255,61,154,.5)'; c.beginPath(); for (let i = -12; i <= 12; i++) { c.moveTo(w / 2 + i * 12, hy); c.lineTo(w / 2 + i * 90, h); } for (let i = 0; i < 7; i++) { const k = (i + ((t * 0.4) % 1)) / 7; c.moveTo(0, hy + (h - hy) * k * k); c.lineTo(w, hy + (h - hy) * k * k); } c.stroke();
    const n = Math.max(6, Math.round(w / 58)), bw = w / n; for (let r = 0; r < 4; r++) for (let i = 0; i < n; i++) { if ((i * 5 + r * 3 + Math.floor(t * 0.8)) % 13 === 0) continue; c.fillStyle = `hsl(${(330 + r * 45) % 360} 95% 64%)`; c.fillRect(i * bw + 2, h * 0.06 + r * 22, bw - 4, 18); c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(i * bw + 2, h * 0.06 + r * 22, bw - 4, 4); }
    const tri = (v: number) => Math.abs(((v % 2) + 2) % 2 - 1), bx = tri(t * 0.43) * (w - 30) + 15, by = h * 0.06 + 96 + tri(t * 0.8) * (h * 0.5 - 90); c.fillStyle = '#fff'; c.beginPath(); c.arc(bx, by, 7, 0, 7); c.fill(); c.fillStyle = '#3df0ff'; c.fillRect(Math.min(w - 90, Math.max(0, bx - 45)), h * 0.6, 90, 10);
  },
};
