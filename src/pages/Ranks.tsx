import { useState } from 'react';
import { m } from 'framer-motion';
import { GAME, GAMES, type GameId } from '../data/games';
import { Avatar, fmt } from '../ui/bits';
import { Challenges } from './Home';
import { link } from '../ui/router';
import { useStore } from '../state/store';
import { overall } from '../state/progression';

export function Spark({ data, color }: { data: { norm: number; at: number; score: number }[]; color: string }) {
  const w = 280, h = 84, x = (i: number) => (data.length < 2 ? w / 2 : 6 + (i / (data.length - 1)) * (w - 12)), y = (v: number) => h - 8 - (v / 1000) * (h - 16);
  return <svg viewBox={`0 0 ${w} ${h}`} width="100%" role="img" aria-label={`Ratings of the last ${data.length} games, latest ${data[data.length - 1].norm} of 1,000`}><path d={`M0 ${y(500)}H${w}`} stroke="var(--line)" strokeDasharray="3 5" /><polyline points={data.map((d, i) => `${x(i)},${y(d.norm)}`).join(' ')} fill="none" stroke={color} strokeWidth="2.5" />{data.map((d, i) => <rect key={d.at} x={x(i) - 3} y={y(d.norm) - 3} width="6" height="6" fill={color}><title>{`${fmt(d.score)} points, rated ${d.norm}`}</title></rect>)}</svg>;
}
export function Ranks() {
  const { board, player } = useStore(), [tab, setTab] = useState<'all' | 'tour' | GameId>('all');
  const rows = tab === 'all' ? overall(board).map((r) => ({ id: r.player, player: r.player, name: r.name, avatar: r.avatar, score: r.total, sub: `${Object.keys(r.best).length} of 5 games` })) : board.filter((e) => e.board === tab).slice(0, 20).map((e) => ({ id: e.id, player: e.player, name: e.name, avatar: e.avatar, score: e.score, sub: new Date(e.at).toLocaleDateString() }));
  const played = GAMES.filter((g) => player.games[g.id].history.length);
  return <div className="wrap py-14"><h1 className="text-[clamp(36px,6vw,76px)]">Rankings</h1><p className="muted mt-4 mb-8 max-w-[62ch]">These are scores set on this device, by whoever has played on it. There is no online board yet, and we will never fill one with made-up names.</p>
    <div className="tabs" role="group" aria-label="Board">{([['all', 'Overall'], ['tour', 'World tour'], ...GAMES.map((g) => [g.id, g.name])] as [typeof tab, string][]).map(([k, t]) => <button key={k} className={`btn small ${tab === k ? 'on' : ''}`} aria-pressed={tab === k} onClick={() => setTab(k)}>{t}</button>)}</div>
    <div className="grid lg:grid-cols-[1.4fr_1fr] gap-12 mt-8"><div>{rows.length ? <ol className="m-0 p-0 list-none">{rows.map((r, i) => <m.li layout key={r.id} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 28, delay: Math.min(i, 8) * 0.03 }} className="flex items-center gap-4 px-4 py-3 mb-1" style={{ background: i === 0 ? 'var(--gold)' : r.player === player.id ? 'var(--raise)' : 'var(--deep)', color: i === 0 ? '#2a1306' : undefined }}><span className="px text-3xl w-10">{i + 1}</span><Avatar i={r.avatar} size={i ? 38 : 52} /><span className="min-w-0"><span className="font-semibold block truncate">{r.name}</span><span className="text-sm opacity-75">{r.sub}</span></span><span className={`px ml-auto ${i ? 'text-2xl' : 'text-4xl'}`}>{fmt(r.score)}</span></m.li>)}</ol> : <div className="panel"><h2 className="text-2xl">Nobody here yet</h2><p className="mt-3">{tab === 'tour' ? 'Finish a grand tour to open this board.' : 'One finished game puts you at number one.'}</p><a className="btn go mt-5" {...link(tab === 'tour' ? '/tour' : tab === 'all' ? '/arcade' : '/play/' + tab)}>Play</a></div>}{tab === 'all' && rows.length > 0 && <p className="muted text-sm mt-4">Overall adds your best rating in each game, 1,000 at most per game.</p>}</div>
      <div><h2 className="text-2xl mb-4">Challenges</h2><Challenges /></div></div>
    <section className="mt-16"><h2 className="text-3xl">Your form</h2><p className="muted mt-3 mb-6">Your last 30 games, each rated out of 1,000. The dashed line is par.</p>{played.length ? <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">{played.map((g) => <div key={g.id}><p className="font-semibold mb-2" style={{ color: g.color }}>{GAME[g.id].name}, best {fmt(player.games[g.id].best)}</p><Spark data={player.games[g.id].history} color={g.color} /></div>)}</div> : <p className="muted">Play a game and its line starts here.</p>}</section></div>;
}
