import { useEffect, useRef } from 'react';
import { GAMES, type GameId } from '../data/games';
import { MASK_W, isLand } from '../data/land';
import { MapLights } from './Twinkle';
import { useStore } from '../state/store';
const TOP = 5, ROWS = 54; // rows shown: 77.5N to 57.5S
export const mapXY = (lat: number, lon: number): [number, number] => [((lon + 180) / 360) * MASK_W, ((90 - lat) / 180) * 72 - TOP];

/** Pixel world map. Pins are real buttons; `reached` draws the route up to that many stops. */
export function WorldMap({ active, done = [], onPick, reached, twinkle, path }: { path?: GameId[]; twinkle?: boolean; active?: GameId | null; done?: GameId[]; onPick?: (g: GameId) => void; reached?: number }) {
  const ref = useRef<HTMLCanvasElement>(null), theme = useStore((s) => s.theme);
  useEffect(() => {
    const cv = ref.current!, k = 10; cv.width = MASK_W * k; cv.height = ROWS * k; const c = cv.getContext('2d')!, css = getComputedStyle(document.documentElement); const land = css.getPropertyValue('--line').trim(); c.clearRect(0, 0, cv.width, cv.height);
    const pins = GAMES.map((g) => ({ g, p: mapXY(g.lat, g.lon) }));
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < MASK_W; x++) { const l = isLand(x, y + TOP); let near = null as null | string, d0 = 99; for (const { g, p } of pins) { const d = Math.hypot(p[0] - x - 0.5, p[1] - y - 0.5); if (d < d0) { d0 = d; near = g.color; } } if (l) { c.globalAlpha = 1; c.fillStyle = land; c.fillRect(x * k + 1, y * k + 1, k - 2, k - 2); if (d0 < 11) { c.globalAlpha = 1 - d0 / 11; c.fillStyle = near!; c.fillRect(x * k + 1, y * k + 1, k - 2, k - 2); } } else if ((x + y) % 3 === 0) { c.globalAlpha = d0 < 9 ? 0.7 : 0.22; c.fillStyle = d0 < 9 ? near! : land; c.fillRect(x * k + 4, y * k + 4, 2, 2); } }
  }, [theme]);
  const R = path ? path.map((id) => GAMES.find((g) => g.id === id)!) : GAMES;
  const seg = (i: number) => { const [x1, y1] = mapXY(R[i].lat, R[i].lon), [x2, y2] = mapXY(R[i + 1].lat, R[i + 1].lon); return `M${x1} ${y1} Q${(x1 + x2) / 2} ${Math.min(y1, y2) - 9} ${x2} ${y2}`; };
  return <div className="map"><canvas ref={ref} aria-hidden="true" />
    <svg viewBox={`0 0 ${MASK_W} ${ROWS}`} aria-hidden="true">{R.slice(1).map((_, i) => <g key={i} fill="none"><path d={seg(i)} stroke="#fff" strokeOpacity=".4" strokeWidth=".35" strokeDasharray="1 1.1" />{reached !== undefined && i < reached - 1 && <path d={seg(i)} stroke={R[i + 1].color} strokeWidth=".8" pathLength={1} strokeDasharray="1" style={i === reached - 2 ? { animation: 'draw 1.6s ease-out both' } : undefined} />}</g>)}</svg><style>{'@keyframes draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}'}</style>{twinkle && <MapLights />}
    {GAMES.map((g) => { const [x, y] = mapXY(g.lat, g.lon), d = done.includes(g.id); return <button key={g.id} data-g={g.id} className={`pin ${d ? 'done' : ''} ${active === g.id ? 'active' : ''}`} style={{ left: `${(x / MASK_W) * 100}%`, top: `${(y / ROWS) * 100}%`, '--g': g.color } as any} onClick={() => onPick?.(g.id)} disabled={!onPick} aria-pressed={active === g.id} aria-label={`${g.place}: ${g.name}${d ? ', stamped' : ''}`}><i /><span>{g.place}</span></button>; })}
  </div>;
}
