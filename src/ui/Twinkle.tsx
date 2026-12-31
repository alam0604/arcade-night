import { useEffect, useRef, type ReactNode } from 'react';
import { GAMES } from '../data/games';
import { MASK_W, isLand } from '../data/land';
import { useReduced } from './bits';

/** Draws at a gentle rate, only while on screen and in the front tab. One still frame for reduced motion. */
function useTicker(draw: (c: CanvasRenderingContext2D, w: number, h: number, t: number) => void, fps = 24) {
  const ref = useRef<HTMLCanvasElement>(null), reduced = useReduced();
  useEffect(() => {
    const cv = ref.current!, c = cv.getContext('2d')!, dpr = Math.min(2, devicePixelRatio || 1); let raf = 0, last = 0, seen = false;
    const paint = (t: number) => { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); } c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h); draw(c, w, h, t); };
    const f = (n: number) => { raf = 0; if (!seen || document.hidden) return; if (n - last >= 1000 / fps - 2) { last = n; paint(n / 1000); } raf = requestAnimationFrame(f); }, kick = () => { if (!raf && !reduced) raf = requestAnimationFrame(f); };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) kick(); }), ro = new ResizeObserver(() => paint(reduced ? 3 : performance.now() / 1000)); io.observe(cv); ro.observe(cv); document.addEventListener('visibilitychange', kick);
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); document.removeEventListener('visibilitychange', kick); };
  }, [reduced, fps]);
  return ref;
}
const noise = (i: number) => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
const glint = (c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, a: number) => { c.globalAlpha = a; c.fillStyle = color; c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill(); };

let halo: HTMLCanvasElement | null = null;
const glow = () => { if (halo) return halo; halo = document.createElement('canvas'); halo.width = halo.height = 48; const g = halo.getContext('2d')!, r = g.createRadialGradient(24, 24, 0, 24, 24, 24); r.addColorStop(0, 'rgba(255,214,130,.95)'); r.addColorStop(0.35, 'rgba(255,170,60,.4)'); r.addColorStop(1, 'rgba(255,150,40,0)'); g.fillStyle = r; g.fillRect(0, 0, 48, 48); return halo; };

/** Marquee frame: evenly spaced bulbs, each with its own shimmer, and a soft wave running round. */
export function Marquee({ children }: { children: ReactNode }) {
  const ref = useTicker((c, w, h, t) => {
    const e = 11, nx = Math.max(4, Math.round((w - e * 2) / 22)), ny = Math.max(4, Math.round((h - e * 2) / 22)), n = 2 * (nx + ny), g = glow();
    for (let i = 0; i < n; i++) {
      const [x, y] = i < nx ? [e + (i / nx) * (w - e * 2), e] : i < nx + ny ? [w - e, e + ((i - nx) / ny) * (h - e * 2)] : i < 2 * nx + ny ? [w - e - ((i - nx - ny) / nx) * (w - e * 2), h - e] : [e, h - e - ((i - 2 * nx - ny) / ny) * (h - e * 2)];
      const wave = Math.pow(0.5 + 0.5 * Math.sin((i / n) * Math.PI * 2 * 6 - t * 2.2), 3), own = Math.pow(0.5 + 0.5 * Math.sin(t * (1.1 + noise(i) * 1.9) + noise(i + 500) * 40), 5), b = Math.min(1, 0.24 + wave * 0.5 + own * 0.75);
      c.globalAlpha = b; const r = 9 + b * 8; c.drawImage(g, x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; c.fillStyle = `hsl(${36 + b * 8} 100% ${46 + b * 46}%)`; c.beginPath(); c.arc(x, y, 3.8, 0, 7); c.fill();
      if (own > 0.93) glint(c, x, y, 11 * own, '#fff', (own - 0.93) * 12);
    }
    c.globalAlpha = 1;
  });
  return <section className="bulbs"><canvas ref={ref} aria-hidden="true" /><div>{children}</div></section>;
}

const TOP = 5, ROWS = 54;
const LIGHTS = (() => { const o: { x: number; y: number; land: boolean; c: string }[] = []; for (let i = 0, k = 0; k < 230 && i < 6000; i++) { const x = Math.floor(noise(i) * MASK_W), y = Math.floor(noise(i + 9000) * ROWS), land = isLand(x, y + TOP); if (!land && k % 4) continue; let c = land ? '#ffe7a8' : '#bcd2ff', best = 13; if (land) for (const g of GAMES) { const d = Math.hypot(((g.lon + 180) / 360) * MASK_W - x, ((90 - g.lat) / 180) * 72 - TOP - y); if (d < best) { best = d; c = g.color; } } o.push({ x, y, land, c }); k++; } return o; })();
/** City lights and sea sparkle over the pixel map. */
export function MapLights() {
  const ref = useTicker((c, w, h, t) => {
    const s = w / MASK_W, v = h / ROWS;
    LIGHTS.forEach((l, i) => { const p = Math.pow(0.5 + 0.5 * Math.sin(t * (0.7 + noise(i + 77) * 1.8) + noise(i + 300) * 60), l.land ? 4 : 9); if (p < 0.03) return; const x = (l.x + 0.5) * s, y = (l.y + 0.5) * v; c.fillStyle = l.c; if (l.land) { c.globalAlpha = p * 0.3; c.fillRect(x - s, y - v, s * 2, v * 2); } c.globalAlpha = p; const q = s * (l.land ? 0.8 : 0.34); c.fillRect(x - q / 2, y - q / 2, q, q); if (p > 0.9 && i % 5 === 0) glint(c, x, y, s * 1.9 * p, '#fff', (p - 0.9) * 9); });
    GAMES.forEach((g, i) => { const x = ((g.lon + 180) / 360) * w, y = (((90 - g.lat) / 180) * 72 - TOP) * v, k = (t * 0.45 + i * 0.2) % 1; c.globalAlpha = (1 - k) * 0.8; c.strokeStyle = g.color; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 7 + k * 20, 0, 7); c.stroke(); const b = Math.pow(0.5 + 0.5 * Math.sin(t * 1.9 + i * 1.7), 6); glint(c, x, y, 20 * b, '#fff', b); });
    c.globalAlpha = 1;
  });
  return <canvas ref={ref} aria-hidden="true" style={{ pointerEvents: 'none' }} />;
}
