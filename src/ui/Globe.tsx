import { useEffect, useRef } from 'react';
import { GAMES } from '../data/games';
import { MASK_H, MASK_W, isLand } from '../data/land';
import { drawSprite } from '../games/sprites';
import { audio } from '../engine/audio';
import { useReduced } from './bits';

/** The hero: a pixel globe with all five games happening on and around it. The ship follows the pointer; a click fires. */
const RAD = Math.PI / 180;
const DOTS = (() => { const o: number[] = []; for (let y = 0; y < MASK_H; y++) { const lat = (90 - ((y + 0.5) * 180) / MASK_H) * RAD, stepX = Math.max(1, Math.round(1 / Math.max(0.15, Math.cos(lat)))); for (let x = 0; x < MASK_W; x += stepX) { const lon = (-180 + ((x + 0.5) * 360) / MASK_W) * RAD; o.push(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon), isLand(x, y) ? 1 : 0); } } return new Float32Array(o); })();

export function Globe({ onHit }: { onHit?: (n: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null), reduced = useReduced(), cb = useRef(onHit); cb.current = onHit;
  useEffect(() => {
    const cv = ref.current!, c = cv.getContext('2d')!; let w = 0, h = 0, raf = 0, last = 0, t = 0, seen = true, spin = -1.4, tilt = 0.32, mx = 0.5, my = 0.5, shipX = 0, hits = 0;
    const foes = Array.from({ length: 14 }, (_, i) => ({ a: (i / 14) * Math.PI * 2, dead: 0, x: 0, y: 0, front: false, k: (['mask', 'moth', 'kasa', 'lantern'] as const)[i % 4], c: ['#ff3d9a', '#a06bff', '#3d9bff', '#3df0ff'][i % 4] }));
    const shots: { x: number; y: number }[] = [], bits: { x: number; y: number; vx: number; vy: number; l: number; c: string }[] = [];
    const blocks = Array.from({ length: 7 }, (_, i) => ({ x: (i * 0.147 + 0.06) % 1, y: (i * 0.29) % 1, s: 9 + (i % 3) * 5, r: i % 4, c: ['#6fe9ff', '#c48bff', '#ffe27a', '#4be3a4'][i % 4], m: i % 4 }));
    const shapes = [[0, 0, 1, 0, 2, 0, 1, 1], [0, 0, 0, 1, 0, 2, 1, 2], [0, 0, 1, 0, 1, 1, 2, 1], [0, 0, 1, 0, 0, 1, 1, 1]];
    const ball = { x: 80, y: 80, vx: 210, vy: 170, tr: [] as number[] };
    const size = () => { const d = Math.min(1.75, devicePixelRatio || 1); w = cv.clientWidth; h = cv.clientHeight; cv.width = w * d; cv.height = h * d; c.setTransform(d, 0, 0, d, 0, 0); if (!shipX) shipX = w * 0.7; draw(); };
    const draw = () => {
      if (!w) return; const css = getComputedStyle(document.documentElement), ink = css.getPropertyValue('--ink').trim() || '#0b0824', A = css.getPropertyValue('--a').trim(), B = css.getPropertyValue('--b').trim();
      const wide = w > 760, R = wide ? Math.min(h * 0.39, w * 0.27) : Math.min(w * 0.38, h * 0.18), cx = wide ? w * 0.7 : w * 0.5, cy = wide ? h * 0.46 : h * 0.23;
      c.fillStyle = ink; c.fillRect(0, 0, w, h);
      const lx = w * mx, ly = h * my, g = c.createRadialGradient(cx + (lx - cx) * 0.15, cy + (ly - cy) * 0.15, R * 0.5, cx, cy, R * 2.3); g.addColorStop(0, A); g.addColorStop(1, 'transparent'); c.globalAlpha = 0.34; c.fillStyle = g; c.fillRect(0, 0, w, h); c.globalAlpha = 1;
      for (let i = 0; i < 90; i++) { const z = 0.3 + (i % 7) / 9; c.globalAlpha = z * 0.8; c.fillStyle = i % 5 ? '#fff' : B; c.fillRect((((i * 211.7 - (mx - 0.5) * 40 * z) % w) + w) % w, (i * 97.3 - (my - 0.5) * 26 * z + h) % h, 1 + z * 1.6, 1 + z * 1.6); } c.globalAlpha = 1;
      for (const b of blocks) { const m = shapes[b.m], X = b.x * w - (mx - 0.5) * b.s * 3, Y = b.y * (h + 160) - 100; c.globalAlpha = 0.5; for (let i = 0; i < 8; i += 2) { c.fillStyle = b.c; c.fillRect(X + m[i] * b.s, Y + m[i + 1] * b.s, b.s - 1, b.s - 1); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(X + m[i] * b.s, Y + m[i + 1] * b.s, b.s - 1, 3); } } c.globalAlpha = 1;
      const orbit = (f: (typeof foes)[number]) => { const s = Math.sin(f.a), co = Math.cos(f.a); f.x = cx + co * R * 1.36; f.y = cy + s * R * 0.42 - co * R * 0.3; f.front = s > 0; if (f.dead <= 0) { c.globalAlpha = f.front ? 1 : 0.45; drawSprite(c, f.k, Math.floor(t * 3), f.x, f.y, (f.front ? 1.1 : 0.75) * Math.max(24, R * 0.13), f.c, '#fff'); c.globalAlpha = 1; } };
      foes.filter((f) => Math.sin(f.a) <= 0).forEach(orbit);
      const sph = c.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R); sph.addColorStop(0, '#2d2080'); sph.addColorStop(1, '#0a0626'); c.fillStyle = sph; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
      const cs = Math.cos(spin), sn = Math.sin(spin), ct = Math.cos(tilt), st = Math.sin(tilt), px = Math.max(2, R / 62);
      const proj = (X: number, Y: number, Z: number): [number, number, number] => { const x = X * cs + Z * sn, z = -X * sn + Z * cs; return [cx + x * R, cy - (Y * ct - z * st) * R, Y * st + z * ct]; };
      for (let i = 0; i < DOTS.length; i += 4) { const x = DOTS[i] * cs + DOTS[i + 2] * sn, z0 = -DOTS[i] * sn + DOTS[i + 2] * cs, z = DOTS[i + 1] * st + z0 * ct; if (z < 0.02) continue; const y = DOTS[i + 1] * ct - z0 * st, land = DOTS[i + 3]; if (!land && (i >> 2) % 3) continue; c.globalAlpha = land ? 0.35 + z * 0.65 : 0.16 + z * 0.1; c.fillStyle = land ? (z > 0.86 ? '#c4fff5' : B) : '#7a6bd8'; const s = land ? px * (0.6 + z * 0.55) : 1.4; c.fillRect(cx + x * R - s / 2, cy - y * R - s / 2, s, s); }
      c.globalAlpha = 1;
      // Serpent, travelling a winding great circle
      for (let i = 34; i >= 0; i--) { const u = t * 0.55 - i * 0.034, la = Math.sin(u * 2.3) * 0.62, lo = u; const [x, y, z] = proj(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)); if (z < 0) continue; c.fillStyle = i ? (i % 2 ? '#2be8a0' : '#17a878') : '#eafff5'; const s = (i ? 1 : 1.35) * R * 0.052 * (0.55 + z * 0.5); c.fillRect(x - s / 2, y - s / 2, s, s); }
      // Origins
      for (const m of GAMES) { const la = m.lat * RAD, lo = m.lon * RAD, X = Math.cos(la) * Math.sin(lo), Y = Math.sin(la), Z = Math.cos(la) * Math.cos(lo), [x, y, z] = proj(X, Y, Z); if (z < 0.05) continue; const k = 1.2 + Math.sin(t * 2.4 + la) * 0.03, [x2, y2] = proj(X * k, Y * k, Z * k); c.strokeStyle = m.color; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke(); c.fillStyle = m.color; c.fillRect(x2 - 5, y2 - 5, 10, 10); c.fillStyle = '#fff'; c.fillRect(x2 - 2, y2 - 2, 4, 4); }
      foes.filter((f) => Math.sin(f.a) > 0).forEach(orbit);
      for (let i = 0; i < ball.tr.length; i += 2) { c.globalAlpha = i / ball.tr.length / 1.5; c.fillStyle = `hsl(${(t * 90 + i * 9) % 360} 95% 65%)`; const s = 2 + (i / ball.tr.length) * 7; c.fillRect(ball.tr[i] - s / 2, ball.tr[i + 1] - s / 2, s, s); } c.globalAlpha = 1; c.fillStyle = '#fff'; c.beginPath(); c.arc(ball.x, ball.y, 5, 0, 7); c.fill();
      c.fillStyle = '#e6fdff'; for (const s of shots) c.fillRect(s.x - 2, s.y - 9, 4, 18); for (const b of bits) { c.globalAlpha = Math.max(0, b.l * 1.6); c.fillStyle = b.c; c.fillRect(b.x - 3, b.y - 3, 6, 6); } c.globalAlpha = 1;
      drawSprite(c, 'ship', 0, shipX, wide ? h * 0.93 : cy + R * 0.98, wide ? 44 : 34, '#f0ecff', B);
    };
    const f = (now: number) => {
      raf = 0; if (!seen || document.hidden) return; const dt = Math.max(0, Math.min(0.04, (now - last) / 1000)); last = now; t += dt;
      spin -= dt * 0.13; tilt += (0.32 + (my - 0.5) * 0.5 - tilt) * dt * 2; const lo = w > 760 ? w * 0.4 : 20; shipX += (Math.min(w - 24, Math.max(lo, mx * w)) - shipX) * Math.min(1, dt * 7);
      for (const a of foes) { a.a += dt * 0.32; if (a.dead > 0) a.dead -= dt; } for (const b of blocks) { b.y += dt * 0.022 * (b.s / 9); if (b.y > 1) b.y = -0.05; }
      ball.x += ball.vx * dt; ball.y += ball.vy * dt; if (ball.x < 6 || ball.x > w - 6) { ball.vx = Math.sign(w / 2 - ball.x) * 210; } if (ball.y < 6 || ball.y > h - 6) ball.vy = Math.sign(h / 2 - ball.y) * 170; ball.tr.push(ball.x, ball.y); if (ball.tr.length > 44) ball.tr.splice(0, 2);
      for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i]; s.y -= 760 * dt; let gone = s.y < -10; for (const a of foes) if (!gone && a.dead <= 0 && a.front && Math.abs(a.x - s.x) < 28 && Math.abs(a.y - s.y) < 24) { a.dead = 5; gone = true; hits++; cb.current?.(hits); audio.sfx('hit'); for (let k = 0; k < 14; k++) bits.push({ x: a.x, y: a.y, vx: (Math.random() - 0.5) * 420, vy: (Math.random() - 0.5) * 420, l: 0.6, c: a.c }); } if (gone) shots.splice(i, 1); }
      for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.l -= dt; if (b.l <= 0) bits.splice(i, 1); }
      draw(); if (!reduced) raf = requestAnimationFrame(f);
    };
    const kick = () => { if (!raf && !reduced) { last = performance.now(); raf = requestAnimationFrame(f); } };
    const move = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width; my = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)); };
    const fire = (e: PointerEvent) => { if (reduced) return; move(e); audio.unlock(); if (shots.length < 8) { const wide = w > 760; shots.push({ x: shipX, y: wide ? h * 0.9 : h * 0.23 + Math.min(w * 0.38, h * 0.18) * 0.9 }); audio.sfx('shoot'); } };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) kick(); }), ro = new ResizeObserver(size); io.observe(cv); ro.observe(cv); addEventListener('pointermove', move, { passive: true }); cv.addEventListener('pointerdown', fire); document.addEventListener('visibilitychange', kick); size(); kick();
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); removeEventListener('pointermove', move); cv.removeEventListener('pointerdown', fire); document.removeEventListener('visibilitychange', kick); };
  }, [reduced]);
  return <canvas ref={ref} aria-hidden="true" />;
}
