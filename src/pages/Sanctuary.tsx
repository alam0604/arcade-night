import { useEffect, useRef, useState } from 'react';
import { DECO, DECOS, SKIES, starsLeft, type Placed } from '../data/garden';
import { useStore } from '../state/store';
import { audio } from '../engine/audio';
import { Glyph, useReduced } from '../ui/bits';
import { go } from '../ui/router';
import { GardenWorld } from '../world/garden';
import { guessLevel } from '../world/stage';

const Star = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1l3.1 7.3 7.9.6-6 5.1 1.9 7.7L12 17.6l-6.9 4.1L7 14 1 8.9l7.9-.6z" /></svg>;
/** The player's own garden. Every star caught in Paper Wings can become something here. */
export default function Sanctuary() {
  const S = useStore(), { garden } = S, stars = starsLeft(S.player, garden), reduced = useReduced(), canvas = useRef<HTMLCanvasElement>(null), world = useRef<GardenWorld | null>(null), spots = useRef(new Map<string, HTMLButtonElement>()), [pics, setPics] = useState<Record<string, string>>({}), [sel, setSel] = useState(''), [say, setSay] = useState(''), [broken, setBroken] = useState(false), held = useRef<{ q: Placed; x: number; y: number; px: number; py: number } | null>(null), pan = useRef<{ x: number; moved: boolean } | null>(null), quality = S.settings.effects;
  useEffect(() => {
    let w: GardenWorld; try { w = new GardenWorld(canvas.current!, quality === 'auto' ? guessLevel() : quality, quality === 'auto', reduced); } catch { setBroken(true); return; }
    world.current = w; setPics(w.portraits()); w.sync(useStore.getState().garden); const o = { x: 0, y: 0, w: 0, h: 0, z: 0 };
    w.onFrame = () => { for (const [id, el] of spots.current) if (w.spot(id, o)) { const W = Math.max(44, o.w), H = Math.max(44, o.h); el.style.transform = `translate(${(o.x - W / 2).toFixed(1)}px,${(o.y - H / 2).toFixed(1)}px)`; el.style.width = `${W.toFixed(0)}px`; el.style.height = `${H.toFixed(0)}px`; el.style.zIndex = String(o.z); } };
    w.start(); if (import.meta.env.DEV) (window as any).garden = w; return () => { world.current = null; w.dispose(); };
  }, [quality, reduced]);
  useEffect(() => { world.current?.sync(garden); }, [garden]);
  useEffect(() => { const w = world.current; if (w) { w.chosen = sel; if (sel && !held.current) w.look(sel); } }, [sel]);
  const now = garden.put.find((q) => q.id === sel);
  const buy = (k: (typeof DECOS)[number]) => { const n = garden.put.filter((q) => q.k === k.id).length; if (n >= k.max) { setSay(`The garden is full of ${k.name.toLowerCase()}`); return; } const id = S.gardenBuy(k.id); if (!id) { setSay(`${k.cost - stars} more stars for this`); audio.sfx('crumple'); return; } setSel(id); setSay(''); audio.sfx('box'); };
  const away = () => { if (!now) return; S.gardenRemove(now.id); setSay(`${DECO[now.k].cost} stars returned`); setSel(''); audio.sfx('click'); };
  const sky = (id: (typeof SKIES)[number]) => { if (S.gardenSky(id.id)) { setSay(''); audio.sfx('click'); } else { setSay(`${id.cost - stars} more stars for ${id.name.toLowerCase()}`); audio.sfx('crumple'); } };
  const move = (q: Placed, dx: number, dy: number) => { const d = DECO[q.k].air ? -dy : dy; S.gardenMove(q.id, q.x + dx, q.y + d); };
  return <section className="sanct" data-sky={garden.sky} aria-label="Origami Sanctuary">
    <canvas ref={canvas} aria-hidden="true" />
    <div className="ground" onPointerDown={(e) => { pan.current = { x: e.clientX, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={(e) => { const p = pan.current; if (!p) return; if (Math.abs(e.clientX - p.x) > 4) p.moved = true; if (p.moved) { world.current?.panBy(e.clientX - p.x); p.x = e.clientX; } }} onPointerUp={() => { if (pan.current && !pan.current.moved) setSel(''); pan.current = null; }} onPointerCancel={() => { pan.current = null; }} />
    <div className="spots" role="group" aria-label="Your garden">{garden.put.map((q) => <button key={q.id} ref={(el) => { if (el) spots.current.set(q.id, el); else spots.current.delete(q.id); }} aria-pressed={sel === q.id} aria-label={`${DECO[q.k].name}. Arrow keys move it, Delete puts it away`} onFocus={() => setSel(q.id)}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); held.current = { q: { ...q }, x: q.x, y: q.y, px: e.clientX, py: e.clientY }; setSel(q.id); setSay(''); }}
      onPointerMove={(e) => { const h = held.current, w = world.current; if (!h || !w || h.q.id !== q.id) return; const d = w.drag(q.k, e.clientX - h.px, e.clientY - h.py); h.q.x = Math.max(-1, Math.min(1, h.x + d.x)); h.q.y = Math.max(0, Math.min(1, h.y + d.y)); w.nudge(h.q); }}
      onPointerUp={() => { const h = held.current; held.current = null; if (h && (h.q.x !== h.x || h.q.y !== h.y)) { S.gardenMove(h.q.id, h.q.x, h.q.y); audio.sfx('feather'); } }} onPointerCancel={() => { const h = held.current; held.current = null; if (h) world.current?.nudge({ ...h.q, x: h.x, y: h.y }); }}
      onKeyDown={(e) => { const k = e.key, s = 0.04; if (k === 'ArrowLeft') move(q, -s, 0); else if (k === 'ArrowRight') move(q, s, 0); else if (k === 'ArrowUp') move(q, 0, -s * 1.5); else if (k === 'ArrowDown') move(q, 0, s * 1.5); else if (k === 'Delete' || k === 'Backspace') away(); else return; e.preventDefault(); }} />)}</div>
    <header><button className="sheet" aria-label="Back to Paper Wings" onClick={() => go('/play/wings')}><Glyph n="back" /></button><h1>Sanctuary</h1><p className="purse" aria-label={`${stars} stars to spend`}><Star />{stars}</p></header>
    <div className="skies" role="radiogroup" aria-label="Sky">{SKIES.map((q) => { const own = garden.skies.includes(q.id); return <button key={q.id} role="radio" aria-checked={garden.sky === q.id} aria-label={own ? q.name : `${q.name}, ${q.cost} stars`} onClick={() => sky(q)}>{q.name}{!own && <small><Star />{q.cost}</small>}</button>; })}</div>
    <p className="word" role="status">{broken ? 'This garden needs 3D graphics, which this browser has turned off' : say || (!garden.put.length ? (stars >= 5 ? 'Fold something for your garden' : 'Stars you catch in Paper Wings grow this garden') : '')}</p>
    {now && <button className="sheet away" onClick={away}>Put away {DECO[now.k].name.toLowerCase()}</button>}
    <div className="shelf" role="group" aria-label="Fold something new">{DECOS.map((d) => { const n = garden.put.filter((q) => q.k === d.id).length, full = n >= d.max; return <button key={d.id} data-off={full || stars < d.cost ? 1 : undefined} aria-label={`${d.name}, ${full ? 'all placed' : `${d.cost} stars`}`} onClick={() => buy(d)}>{pics[d.id] && <img src={pics[d.id]} alt="" draggable={false} />}<span>{d.name}</span><small>{full ? 'All placed' : <><Star />{d.cost}</>}</small></button>; })}</div>
  </section>;
}
