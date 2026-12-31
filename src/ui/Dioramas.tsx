import { useEffect, useRef, useState } from 'react';
import { FRESH, GAME, type GameId } from '../data/games';
import type { Shelf } from '../world/dioramas';
import { Preview, click, fmt, useReduced } from './bits';
import { useStore } from '../state/store';
import { go, link } from './router';

/** Four small living models. Point at one and it wakes up; pick one and you fly in. */
export function Dioramas() {
  const box = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), shelf = useRef<Shelf | null>(null), reduced = useReduced(), [flat, setFlat] = useState(false), [gone, setGone] = useState<GameId | null>(null), games = useStore((s) => s.player.games);
  useEffect(() => {
    let dead = false, raf = 0, last = 0, seen = true; const c = cv.current!, b = box.current!, still = reduced;
    const draw = (dt: number) => { const s = shelf.current; if (!s) return; const o = c.getBoundingClientRect(), r: Partial<Record<GameId, DOMRect>> = {}; b.querySelectorAll<HTMLElement>('[data-g]').forEach((e) => { const q = e.getBoundingClientRect(); r[e.dataset.g as GameId] = new DOMRect(q.x - o.x, q.y - o.y, q.width, q.height); }); s.draw(dt, r, still); };
    const f = (n: number) => { raf = 0; if (dead || !seen || document.hidden) return; const dt = Math.min(0.05, (n - last) / 1000); last = n; draw(dt); if (!still) raf = requestAnimationFrame(f); }, kick = () => { if (!raf && !dead) { last = performance.now(); raf = requestAnimationFrame(f); } };
    void import('../world/dioramas').then((m) => { if (dead) return; try { shelf.current = new m.Shelf(c, FRESH); shelf.current.size(); kick(); } catch { setFlat(true); } }).catch(() => setFlat(true));
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) kick(); }), ro = new ResizeObserver(() => { shelf.current?.size(); draw(0); }); io.observe(b); ro.observe(b); document.addEventListener('visibilitychange', kick);
    return () => { dead = true; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); document.removeEventListener('visibilitychange', kick); shelf.current?.dispose(); shelf.current = null; };
  }, [reduced]);
  const over = (id: GameId | null) => { if (shelf.current) shelf.current.over = id; if (id) void GAME[id].world().catch(() => 0); };
  return <div ref={box} className={`shelf ${gone ? 'zoom' : ''}`}>{!flat && <canvas ref={cv} aria-hidden="true" />}
    {FRESH.map((id) => { const g = GAME[id], l = link('/play/' + id); return <a key={id} data-g={id} {...l} style={{ '--g': g.color, '--g-deep': g.deep } as any} onPointerEnter={() => over(id)} onPointerLeave={() => over(null)} onFocus={() => over(id)} onBlur={() => over(null)} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || reduced || !shelf.current) return l.onClick?.(e); e.preventDefault(); if (gone) return; click(); setGone(id); shelf.current.zoom = { id, k: 0 }; setTimeout(() => go('/play/' + id), 680); }}>{flat && <Preview id={id} />}<span><b>{g.name}</b><small>{g.country}{games[id].best ? `, ${fmt(games[id].best)}` : ''}</small></span></a>; })}</div>;
}
