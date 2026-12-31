import { useState } from 'react';
import { ALL, FRESH, GAME, GAMES, type GameId } from '../data/games';
import { Cabinet } from '../ui/Cabinet';
import { WorldMap } from '../ui/WorldMap';
import { Confetti, Counter, Icon, click } from '../ui/bits';
import { Marquee } from '../ui/Twinkle';
import { ShareDialog } from '../ui/share';
import { Stamp } from '../ui/art';
import { go } from '../ui/router';
import { useStore } from '../state/store';
import { legPar, normalize, tourRank } from '../state/progression';

type Norms = Partial<Record<GameId, number>>;
/** Runs the legs in order. Shared by the public tour and booth mode. */
export function TourRun({ stops, seconds, booth, onEnd, onQuit }: { stops: GameId[]; seconds: number; booth?: boolean; onEnd: (n: Norms, secs: number) => void; onQuit: () => void }) {
  const [i, setI] = useState(0), [norms, setN] = useState<Norms>({}), [travel, setTravel] = useState(false), [secs, setS] = useState(0), g = GAME[stops[i]];
  if (travel) { const to = GAME[stops[i]], from = GAME[stops[i - 1]], total = Object.values(norms).reduce((a, b) => a + b, 0); return <div className="wrap py-10 text-center"><h1 className="text-[clamp(24px,3.2vw,33px)]">{from.place} to {to.place}</h1><p className="mt-3 text-lg"><b>+{norms[from.id]}</b>. Total <span className="text-2xl"><Counter to={total} /></span></p><div className="max-w-[1000px] mx-auto my-6"><WorldMap twinkle path={stops} reached={i + 1} active={to.id} done={Object.keys(norms) as GameId[]} /></div><button className="btn go" autoFocus onClick={() => { click(); setTravel(false); }}>Land in {to.place}</button></div>; }
  return <Cabinet key={g.id} id={g.id} leg={{ seconds, index: i, total: stops.length, booth, difficulty: booth ? 0 : 1, onQuit, onDone: (r, o) => { const n = { ...norms, [g.id]: o?.norm ?? normalize(r.score, legPar(g.id, seconds)) }, s = secs + r.seconds; setN(n); setS(s); if (i + 1 < stops.length) { setI(i + 1); setTravel(true); } else onEnd(n, s); } }} />;
}
export function Breakdown({ norms }: { norms: Norms }) { return <ul className="m-0 p-0 list-none grid gap-3">{GAMES.filter((g) => g.id in norms).map((g) => <li key={g.id} className="flex items-center gap-4"><Icon id={g.id} size={34} /><span className="w-[120px] sm:w-[150px]">{g.place}</span><span className="bar flex-1"><i style={{ width: `${(norms[g.id] ?? 0) / 10}%`, background: g.color }} /></span><span className="px text-2xl w-14 text-right">{norms[g.id] ?? 0}</span></li>)}</ul>; }

const TOURS = [{ name: 'Grand tour', stops: ALL, seconds: 60 }, { name: 'Quick tour', stops: ALL, seconds: 30 }, { name: 'New worlds', stops: FRESH, seconds: 75 }];
export function Tour() {
  const { player, finishTour } = useStore(), [run, setRun] = useState<null | { stops: GameId[]; seconds: number }>(null), [end, setEnd] = useState<null | { norms: Norms; total: number; at: number }>(null), [share, setShare] = useState(false), [k, setK] = useState(0);
  const past = player.tours.filter((t) => !t.quick && t.stops === ALL.length), best = past.reduce((m, t) => Math.max(m, t.total), 0);
  if (run && !end) return <TourRun key={k} {...run} onQuit={() => setRun(null)} onEnd={(norms, seconds) => { const total = Object.values(norms).reduce((a, b) => a + b, 0), at = Date.now(); finishTour({ at, total, norms, seconds, quick: run.seconds < 60 || run.stops.length < ALL.length, stops: run.stops.length }); setEnd({ norms, total, at }); }} />;
  if (end) { const n = Object.keys(end.norms).length, strong = (Object.entries(end.norms) as [GameId, number][]).sort((a, b) => b[1] - a[1])[0][0];
    return <div className="wrap py-14"><Confetti /><div className="grid lg:grid-cols-2 gap-12 items-center"><div><h1 className="text-[clamp(24px,3.5vw,38px)]">You made it round</h1><div className="text-[clamp(58px,9.1vw,93px)] leading-none mt-5" style={{ color: 'var(--gold)' }}><Counter to={end.total} ms={1800} /></div><p className="text-lg"><b>{tourRank(end.total, n)}</b></p><div className="flex flex-wrap gap-3 mt-7"><button className="btn go" onClick={() => setShare(true)}>Share</button><button className="btn" onClick={() => { setEnd(null); setK(k + 1); }}>Go again</button><button className="btn" onClick={() => go('/passport')}>Passport</button></div></div><Breakdown norms={end.norms} /></div><div className="mt-12 p-6 flex flex-wrap justify-center gap-2" style={{ background: '#efe6cf' }}>{GAMES.filter((g) => g.id in end.norms).map((g) => <Stamp key={g.id} id={g.id} at={end.at} size={n > 5 ? 132 : 176} animate />)}</div>
      {share && <ShareDialog onClose={() => setShare(false)} data={{ title: `World tour, ${n} stops`, big: String(end.total), unit: `of ${n},000`, line: `${tourRank(end.total, n)}. Strongest in ${GAME[strong].place}.`, color: '#ffd98a', bars: GAMES.filter((g) => g.id in end.norms).map((g) => ({ id: g.id, norm: end.norms[g.id] ?? 0 })), text: `I went round the world in ${n} games on ARCADIA and scored ${end.total} of ${n},000.` }} />}</div>; }
  return <><Marquee><div className="py-12"><div className="wrap text-center"><h1 className="text-[clamp(26px,4.5vw,52px)]">Around the World in Nine Games</h1><div className="max-w-[980px] mx-auto my-6"><WorldMap twinkle reached={1} active="invaders" done={Object.keys(player.stamps) as GameId[]} /></div><div className="flex flex-wrap justify-center gap-4">{TOURS.map((t, i) => <button key={t.name} className={`btn ${i ? '' : 'go'}`} onClick={() => { click(); setRun({ stops: t.stops, seconds: t.seconds }); }}>{t.name}</button>)}</div><p className="muted mt-4 text-sm">{best ? `Best ${best}` : 'Nine stops, or four new ones'}</p></div></div></Marquee>
    <div className="wrap py-12 max-w-[560px]"><div><h2 className="text-xl mb-4">Last tours</h2>{past.length ? <ol className="m-0 p-0 list-none">{[...past].reverse().slice(0, 5).map((t) => <li key={t.at} className="flex gap-4 py-2"><span>{new Date(t.at).toLocaleDateString()}</span><span className="muted">{tourRank(t.total, t.stops ?? 5)}</span><span className="px text-2xl ml-auto">{t.total}</span></li>)}</ol> : <p className="muted">None yet.</p>}</div></div></>;
}
