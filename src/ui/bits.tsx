import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { GameId } from '../data/games';
import { GAME } from '../data/games';
import { SPRITES } from '../games/sprites';
import { useStore } from '../state/store';
import { audio } from '../engine/audio';
import { PREVIEW } from './previews';

export function useReduced() {
  const m = useStore((s) => s.settings.motion), [sys, set] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => { const q = matchMedia('(prefers-reduced-motion: reduce)'), f = () => set(q.matches); q.addEventListener('change', f); return () => q.removeEventListener('change', f); }, []);
  return m === 'reduced' || (m === 'auto' && sys);
}
export const fmt = (n: number) => Math.floor(n).toLocaleString('en-US');
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export const ICONS: Record<GameId | 'star', readonly string[]> = {
  invaders: SPRITES.mask[0],
  carrom: ['...####...', '.##oooo##.', '.#o####o#.', '#o##oo##o#', '#o#oooo#o#', '#o#oooo#o#', '#o##oo##o#', '.#o####o#.', '.##oooo##.', '...####...'],
  blockverse: ['...ooo....', '...o#o....', '...ooo....', 'ooooooooo.', 'o#oo#oo#o.', 'ooooooooo.'].map((r) => r.replace(/o/g, '@').replace(/#/g, 'o').replace(/@/g, '#')),
  serpent: ['.######...', '#o####o#..', '########..', '......##..', '.#######..', '##........', '##.....##.', '.#######..'],
  prism: ['....##....', '....##....', '...#oo#...', '...#oo#...', '..#oooo#..', '..#oooo#..', '.#oooooo#.', '##########'],
  star: ['....##....', '....##....', '...#oo#...', '####oo####', '.#oooooo#.', '..#oooo#..', '..#o##o#..', '.###..###.', '.#......#.'],
};
export function Icon({ id, size = 40, color, light = '#fff' }: { id: GameId | 'star'; size?: number; color?: string; light?: string }) {
  const rows = ICONS[id], w = rows[0].length, main = color ?? (id === 'star' ? 'currentColor' : GAME[id].color);
  return <svg width={size} height={(size * rows.length) / w} viewBox={`0 0 ${w} ${rows.length}`} shapeRendering="crispEdges" aria-hidden="true" style={{ flex: 'none' }}>{rows.flatMap((r, y) => [...r].map((ch, x) => (ch === '.' ? null : <rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill={ch === '#' ? main : light} />)))}</svg>;
}
/** Eight original mirrored faces, stored as half a grid. */
const FACES = ['.#.. .### #### #o## #### .### .#.#', '..## .### ##o# #### ###o .### #.#.', '#..# ##.# #### #oo# #### ##o# .###', '..#. .### #### o### #### #### #.#.', '#### #### #.o# #### ##oo #### .#..', '...# ..## .### ##o# #### .#.# #...', '.### #### #o.# #o.# #### .#o# ..##', '##.. .### .### ##o# #### ..o# .##.'];
const FC = ['#3df0ff', '#ff3d9a', '#2be8a0', '#ffd23d', '#b48cff', '#ff8a3d', '#7de3ff', '#ff7d8f'];
export const AVATARS = FACES.length;
export function Avatar({ i, size = 48 }: { i: number; size?: number }) {
  const rows = FACES[i % 8].split(' ');
  return <svg width={size} height={size} viewBox="-1 -1.5 10 10" shapeRendering="crispEdges" aria-hidden="true" style={{ background: '#1b1348', flex: 'none' }}>{rows.flatMap((r, y) => [...r, ...[...r].reverse()].map((ch, x) => (ch === '.' ? null : <rect key={`${x}${y}`} x={x} y={y} width="1.02" height="1.02" fill={ch === '#' ? FC[i % 8] : '#0b0824'} />)))}</svg>;
}
const GL: Record<string, string> = { gear: 'M10 2h4v3l2 1 3-1 2 3-2 2v2l2 2-2 3-3-1-2 1v3h-4v-3l-2-1-3 1-2-3 2-2v-2L3 8l2-3 3 1 2-1zM12 9a3 3 0 100 6 3 3 0 000-6z', sound: 'M3 9h4l5-4v14l-5-4H3zM15 8c2 2 2 6 0 8M18 5c4 4 4 10 0 14', mute: 'M3 9h4l5-4v14l-5-4H3zM15 9l6 6M21 9l-6 6', pause: 'M7 4v16M17 4v16', play: 'M6 4l14 8-14 8z', full: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', back: 'M14 5l-7 7 7 7', help: 'M8 9a4 4 0 118 0c0 3-4 3-4 6M12 19v.5', close: 'M5 5l14 14M19 5L5 19' };
export const Glyph = ({ n, size = 22 }: { n: keyof typeof GL | string; size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill={n === 'play' ? 'currentColor' : 'none'} fillRule="evenodd" stroke="currentColor" strokeWidth="2.4" strokeLinecap="square" aria-hidden="true"><path d={GL[n]} /></svg>;

export function Counter({ to, ms = 900 }: { to: number; ms?: number }) {
  const ref = useRef<HTMLSpanElement>(null), from = useRef(0), reduced = useReduced();
  useEffect(() => {
    const a = from.current, el = ref.current!; from.current = to; if (reduced || a === to) { el.textContent = fmt(to); return; }
    let raf = 0; const t0 = performance.now(); const f = (t: number) => { const k = Math.min(1, (t - t0) / ms); el.textContent = fmt(a + (to - a) * (1 - Math.pow(1 - k, 3))); if (k < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf);
  }, [to, ms, reduced]);
  return <span className="px" ref={ref} aria-label={fmt(to)}>0</span>;
}
/** Native dialog: focus trap, Escape and inert background come from the browser. */
export function Dialog({ onClose, label, children, wide }: { onClose: () => void; label: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return <dialog ref={ref} aria-label={label} style={wide ? { width: 'min(860px, 100vw - 24px)' } : undefined} onCancel={(e) => { e.preventDefault(); onClose(); }} onMouseDown={(e) => { if (e.target === ref.current) onClose(); }}><div className="panel">{children}<button className="icon-btn" style={{ position: 'absolute', right: 12, top: 12 }} aria-label="Close" onClick={onClose}><Glyph n="close" /></button></div></dialog>;
}
export function Preview({ id, play = true }: { id: GameId; play?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), reduced = useReduced();
  useEffect(() => {
    const cv = ref.current!, c = cv.getContext('2d')!; let raf = 0, seen = false, last = 0, t = 2.1 + GAME[id].lat; const dpr = Math.min(1.5, devicePixelRatio || 1);
    const draw = () => { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; if (cv.width !== Math.round(w * dpr)) cv.width = Math.round(w * dpr); if (cv.height !== Math.round(h * dpr)) cv.height = Math.round(h * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); PREVIEW[id](c, w, h, t); };
    const f = (now: number) => { raf = 0; if (!seen || document.hidden) return; if (now - last > 30) { t += Math.min(0.05, (now - last) / 1000); last = now; draw(); } if (play && !reduced) raf = requestAnimationFrame(f); };
    const kick = () => { if (!raf) raf = requestAnimationFrame(f); };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) kick(); }); io.observe(cv); const ro = new ResizeObserver(draw); ro.observe(cv); document.addEventListener('visibilitychange', kick);
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); document.removeEventListener('visibilitychange', kick); };
  }, [id, play, reduced]);
  return <canvas ref={ref} aria-hidden="true" />;
}
export function Confetti() {
  const ref = useRef<HTMLCanvasElement>(null), reduced = useReduced();
  useEffect(() => {
    if (reduced) return; const cv = ref.current!, c = cv.getContext('2d')!, w = (cv.width = innerWidth), h = (cv.height = innerHeight), col = ['#ff3d9a', '#3df0ff', '#ffd23d', '#2be8a0', '#b48cff'];
    const ps = Array.from({ length: 130 }, (_, i) => ({ x: w * (i % 2 ? 0.1 : 0.9), y: h * 0.75, vx: (i % 2 ? 1 : -1) * (150 + Math.random() * 520), vy: -500 - Math.random() * 620, s: 6 + Math.random() * 8, c: col[i % 5], r: Math.random() * 9 }));
    let raf = 0, last = performance.now(), life = 0; const f = (n: number) => { const dt = Math.max(0, Math.min(0.04, (n - last) / 1000)); last = n; life += dt; c.clearRect(0, 0, w, h); for (const p of ps) { p.vy += 900 * dt; p.vx *= 0.99; p.x += p.vx * dt; p.y += Math.min(p.vy, 260) * dt; p.r += dt * 6; c.fillStyle = p.c; c.fillRect(p.x, p.y, p.s, p.s * Math.abs(Math.cos(p.r))); } if (life < 4) raf = requestAnimationFrame(f); else c.clearRect(0, 0, w, h); }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf);
  }, [reduced]);
  return <canvas ref={ref} aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 80, pointerEvents: 'none' }} />;
}
export const click = () => { audio.unlock(); audio.sfx('click'); };
/** Two-step button for anything that cannot be undone. */
export function Sure({ label, ask, onYes }: { label: string; ask: string; onYes: () => void }) {
  const [on, set] = useState(false); useEffect(() => { if (!on) return; const t = setTimeout(() => set(false), 5000); return () => clearTimeout(t); }, [on]);
  return <button className="btn small" style={on ? { background: '#ff6b6b', color: '#240409' } : undefined} onClick={() => { if (on) { set(false); onYes(); } else set(true); }}>{on ? ask : label}</button>;
}
