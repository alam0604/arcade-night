import { useEffect, useRef, useState } from 'react';
import { GAMES } from '../data/games';
import { Avatar, Confetti, Counter, Preview, Sure, click, fmt } from '../ui/bits';
import { Breakdown, TourRun } from './Tour';
import { go } from '../ui/router';
import { useStore } from '../state/store';
import { tourRank } from '../state/progression';

const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
/** Unattended event mode: attract screen, initials, five short legs, result, reset. */
export function Booth() {
  const { board, boothEntry, clearBooth } = useStore(), [stage, set] = useState<'attract' | 'name' | 'run' | 'end'>('attract'), [ini, setIni] = useState([0, 0, 0]), [slot, setSlot] = useState(0), [show, setShow] = useState(0), [end, setEnd] = useState<any>(null), [left, setLeft] = useState(0);
  const rows = board.filter((e) => e.board === 'booth'), idle = useRef(0);
  useEffect(() => { if (stage !== 'attract') return; const t = setInterval(() => setShow((s) => (s + 1) % 5), 4000); return () => clearInterval(t); }, [stage]);
  // Walk away and the machine resets itself for the next person in the queue.
  useEffect(() => {
    if (stage === 'attract') return; const limit = stage === 'end' ? 25 : 45; const poke = () => { idle.current = 0; }; idle.current = 0; const ev = ['pointerdown', 'pointermove', 'keydown'] as const; ev.forEach((e) => addEventListener(e, poke));
    const t = setInterval(() => { const playing = document.querySelector('.cab') && !document.querySelector('.cab .over'); if (playing) idle.current = 0; else idle.current++; setLeft(limit - idle.current); if (idle.current >= limit) { setEnd(null); set('attract'); } }, 1000); return () => { clearInterval(t); ev.forEach((e) => removeEventListener(e, poke)); };
  }, [stage]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('button,a,input') && (e.code === 'Enter' || e.code === 'Space')) return;
      if (stage === 'attract' && ['Enter', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) { e.preventDefault(); click(); set('name'); return; }
      if (stage !== 'name') return; const turn = (d: number) => setIni((v) => v.map((x, i) => (i === slot ? (x + d + AZ.length) % AZ.length : x)));
      if (e.code === 'ArrowUp') { e.preventDefault(); turn(1); } else if (e.code === 'ArrowDown') { e.preventDefault(); turn(-1); } else if (e.code === 'ArrowLeft') setSlot((s) => Math.max(0, s - 1)); else if (e.code === 'ArrowRight') setSlot((s) => Math.min(2, s + 1)); else if (e.code === 'Enter') { e.preventDefault(); click(); set('run'); } else { const i = AZ.indexOf(e.key.toUpperCase()); if (e.key.length === 1 && i >= 0) { setIni((v) => v.map((x, q) => (q === slot ? i : x))); setSlot((s) => Math.min(2, s + 1)); } }
    }; addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [stage, slot]);
  const name = ini.map((i) => AZ[i]).join('');
  if (stage === 'run') return <TourRun seconds={45} booth onQuit={() => set('attract')} onEnd={(norms) => { const total = Object.values(norms).reduce((a, b) => a + b, 0), id = boothEntry(name, total), all = useStore.getState().board.filter((e) => e.board === 'booth'); setEnd({ norms, total, rank: all.findIndex((e) => e.id === id) + 1, of: all.length }); set('end'); }} />;
  if (stage === 'end' && end) return <div className="wrap py-12 min-h-[100svh] grid content-center">{end.rank <= 3 && <Confetti />}<div className="grid md:grid-cols-2 gap-12 items-center"><div><h1 className="text-5xl">{name}</h1><div className="text-[130px] leading-none mt-3" style={{ color: 'var(--gold)' }}><Counter to={end.total} ms={1600} /></div><p className="text-xl mt-2">Number {end.rank} of {end.of} on this machine. {tourRank(end.total)}.</p><button className="btn go mt-8" onClick={() => { setEnd(null); setIni([0, 0, 0]); setSlot(0); set('attract'); }}>Next player</button><p className="muted mt-3">Resets in {Math.max(0, left)} seconds</p></div><Breakdown norms={end.norms} /></div></div>;
  if (stage === 'name') return <div className="wrap min-h-[100svh] grid place-content-center text-center"><h1 className="text-5xl">Your initials</h1><div className="flex gap-4 justify-center my-10">{ini.map((v, i) => <div key={i} className="grid gap-2 justify-items-center"><button className="btn" aria-label={`Letter ${i + 1} up`} onClick={() => { setSlot(i); setIni((a) => a.map((x, q) => (q === i ? (x + 1) % AZ.length : x))); }}>▲</button><div className="sign text-[86px] w-[104px] py-4" style={{ background: slot === i ? 'var(--c)' : 'var(--deep)', color: slot === i ? '#16041a' : undefined }} aria-live="polite">{AZ[v]}</div><button className="btn" aria-label={`Letter ${i + 1} down`} onClick={() => { setSlot(i); setIni((a) => a.map((x, q) => (q === i ? (x - 1 + AZ.length) % AZ.length : x))); }}>▼</button></div>)}</div><button className="btn go justify-self-center" onClick={() => { click(); set('run'); }}>Play</button><p className="muted mt-6">Type them, or use the arrows. Five games, 45 seconds each.</p></div>;
  const g = GAMES[show];
  return <div className="relative min-h-[100svh] grid lg:grid-cols-[1.4fr_1fr]"><button className="relative overflow-hidden border-0 p-0 text-left min-h-[58svh]" style={{ background: g.deep }} onClick={() => { click(); set('name'); }}><div className="fill"><Preview key={g.id} id={g.id} /></div><div className="absolute inset-0 p-8 md:p-14 flex flex-col justify-end" style={{ background: 'linear-gradient(transparent 20%, rgba(8,4,28,.92))' }}><h1 className="text-[clamp(44px,7vw,110px)]">Five games. Four minutes.</h1><p className="text-2xl mt-4">Go around the world and beat the board.</p><span className="btn go mt-7 self-start text-2xl">Press any arrow key, or tap</span></div></button>
    <div className="p-8 md:p-12" style={{ background: 'var(--deep)' }}><h2 className="text-3xl mb-6">Today’s machine</h2>{rows.length ? <ol className="m-0 p-0 list-none">{rows.slice(0, 10).map((e, i) => <li key={e.id} className="flex items-center gap-4 py-2 px text-3xl"><span className="w-9 muted">{i + 1}</span><Avatar i={e.avatar} size={36} /><span>{e.name}</span><span className="ml-auto">{fmt(e.score)}</span></li>)}</ol> : <p className="text-xl">No scores yet. The first name on the board is yours.</p>}<div className="mt-10 flex flex-wrap gap-3">{rows.length > 0 && <Sure label="Clear the board" ask="Press again to clear every score" onYes={clearBooth} />}<button className="btn small" onClick={() => go('/')}>Leave booth mode</button></div></div></div>;
}
