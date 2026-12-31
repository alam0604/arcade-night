import { useState } from 'react';
import { GAME, GAMES, type GameId } from '../data/games';
import { Cabinet } from '../ui/Cabinet';
import { WorldMap } from '../ui/WorldMap';
import { Confetti, Counter, Icon, click } from '../ui/bits';
import { ShareDialog } from '../ui/share';
import { Stamp } from '../ui/art';
import { go } from '../ui/router';
import { useStore } from '../state/store';
import { legPar, normalize, tourRank } from '../state/progression';

type Norms = Partial<Record<GameId, number>>;
/** Runs the five legs in order. Shared by the public tour and booth mode. */
export function TourRun({ seconds, booth, onEnd, onQuit }: { seconds: number; booth?: boolean; onEnd: (n: Norms, secs: number) => void; onQuit: () => void }) {
  const [i, setI] = useState(0), [norms, setN] = useState<Norms>({}), [travel, setTravel] = useState(false), [secs, setS] = useState(0), g = GAMES[i];
  if (travel) { const to = GAMES[i], from = GAMES[i - 1], total = Object.values(norms).reduce((a, b) => a + b, 0); return <div className="wrap py-10 text-center"><h1 className="text-[clamp(28px,4.6vw,54px)]">{from.place} to {to.place}</h1><p className="mt-3 text-lg"><b>+{norms[from.id]}</b>. Total <span className="text-2xl"><Counter to={total} /></span></p><div className="max-w-[1000px] mx-auto my-6"><WorldMap reached={i + 1} active={to.id} done={Object.keys(norms) as GameId[]} /></div><button className="btn go" autoFocus onClick={() => { click(); setTravel(false); }}>Land in {to.place}</button></div>; }
  return <Cabinet key={g.id} id={g.id} leg={{ seconds, index: i, total: GAMES.length, booth, difficulty: booth ? 0 : 1, onQuit, onDone: (r, o) => { const n = { ...norms, [g.id]: o?.norm ?? normalize(r.score, legPar(g.id, seconds)) }, s = secs + r.seconds; setN(n); setS(s); if (i + 1 < GAMES.length) { setI(i + 1); setTravel(true); } else onEnd(n, s); } }} />;
}
export function Breakdown({ norms }: { norms: Norms }) { return <ul className="m-0 p-0 list-none grid gap-3">{GAMES.map((g) => <li key={g.id} className="flex items-center gap-4"><Icon id={g.id} size={34} /><span className="w-[120px] sm:w-[150px]">{g.place}</span><span className="bar flex-1"><i style={{ width: `${(norms[g.id] ?? 0) / 10}%`, background: g.color }} /></span><span className="px text-2xl w-14 text-right">{norms[g.id] ?? 0}</span></li>)}</ul>; }

export function Tour() {
  const { player, finishTour } = useStore(), [run, setRun] = useState<null | number>(null), [end, setEnd] = useState<null | { norms: Norms; total: number; at: number }>(null), [share, setShare] = useState(false), [k, setK] = useState(0);
  const past = player.tours.filter((t) => !t.quick), best = past.reduce((m, t) => Math.max(m, t.total), 0);
  if (run && !end) return <TourRun key={k} seconds={run} onQuit={() => setRun(null)} onEnd={(norms, seconds) => { const total = Object.values(norms).reduce((a, b) => a + b, 0), at = Date.now(); finishTour({ at, total, norms, seconds, quick: run < 90 }); setEnd({ norms, total, at }); }} />;
  if (end) { const strong = (Object.entries(end.norms) as [GameId, number][]).sort((a, b) => b[1] - a[1])[0][0];
    return <div className="wrap py-14"><Confetti /><div className="grid lg:grid-cols-2 gap-12 items-center"><div><h1 className="text-[clamp(34px,5vw,62px)]">You made it round</h1><div className="text-[clamp(80px,13vw,150px)] leading-none mt-5" style={{ color: 'var(--gold)' }}><Counter to={end.total} ms={1800} /></div><p className="text-lg">of 5,000. <b>{tourRank(end.total)}</b></p><p className="mt-2 muted">Best game: {GAME[strong].name}</p><div className="flex flex-wrap gap-3 mt-7"><button className="btn go" onClick={() => setShare(true)}>Get your card</button><button className="btn" onClick={() => { setEnd(null); setK(k + 1); }}>Go again</button><button className="btn" onClick={() => go('/passport')}>See your passport</button></div></div><Breakdown norms={end.norms} /></div><div className="mt-12 p-6 flex flex-wrap justify-center gap-2" style={{ background: '#efe6cf' }}>{GAMES.map((g) => <Stamp key={g.id} id={g.id} at={end.at} size={176} animate />)}</div>
      {share && <ShareDialog onClose={() => setShare(false)} data={{ title: 'Around the World in Five Games', big: String(end.total), unit: 'of 5,000', line: `${tourRank(end.total)}. Strongest in ${GAME[strong].place}.`, color: '#ffd98a', bars: GAMES.map((g) => ({ id: g.id, norm: end.norms[g.id] ?? 0 })), text: `I went Around the World in Five Games on ARCADIA and scored ${end.total} of 5,000.` }} />}</div>; }
  return <><div className="bulbs"><div className="py-12"><div className="wrap text-center"><h1 className="text-[clamp(36px,6.4vw,84px)]">Around the World in Five Games</h1><p className="text-lg mt-5 max-w-[60ch] mx-auto">Five games, one score out of 5,000.</p><div className="max-w-[980px] mx-auto my-6"><WorldMap reached={1} active="invaders" done={Object.keys(player.stamps) as GameId[]} /></div><div className="flex flex-wrap justify-center gap-4"><button className="btn go" onClick={() => { click(); setRun(90); }}>Start the grand tour</button><button className="btn" onClick={() => { click(); setRun(45); }}>Quick tour</button></div><p className="muted mt-4 text-sm">Grand tour: 90 seconds each, ranked. Best: {best || 'none yet'}.</p></div></div></div>
    <div className="wrap py-16 grid md:grid-cols-2 gap-12"><div><h2 className="text-3xl">How you are rated</h2><p className="mt-4">Every game is rated out of 1,000. Par earns 500, double par earns 750.</p></div><div><h2 className="text-3xl mb-4">Your last tours</h2>{past.length ? <ol className="m-0 p-0 list-none">{[...past].reverse().slice(0, 5).map((t) => <li key={t.at} className="flex gap-4 py-2"><span>{new Date(t.at).toLocaleDateString()}</span><span className="muted">{tourRank(t.total)}</span><span className="px text-2xl ml-auto">{t.total}</span></li>)}</ol> : <p className="muted">None yet.</p>}</div></div></>;
}
