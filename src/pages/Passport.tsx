import { useEffect, useState } from 'react';
import { GAME, GAMES, type GameId } from '../data/games';
import { Avatar, Icon } from '../ui/bits';
import { PostcardArt, Stamp } from '../ui/art';
import { WorldMap } from '../ui/WorldMap';
import { go } from '../ui/router';
import { useStore } from '../state/store';
import { levelOf, titleOf } from '../state/progression';

export function Passport({ focus }: { focus?: string }) {
  const p = useStore((s) => s.player), [sel, setSel] = useState<GameId>((focus && focus in GAME ? focus : 'invaders') as GameId), [flip, setFlip] = useState<GameId | null>(null), g = GAME[sel], n = Object.keys(p.stamps).length, first = Math.min(...Object.values(p.stamps));
  useEffect(() => { if (focus && focus in GAME) { setSel(focus as GameId); document.getElementById('story')?.scrollIntoView(); } }, [focus]);
  const code = p.name.toUpperCase().replace(/[^A-Z0-9]/g, '<');
  return <div className="wrap py-14"><h1 className="text-[clamp(36px,6vw,76px)]">Arcade passport</h1><p className="muted mt-4 mb-9 max-w-[60ch]">{`${n} of 5 stamps`}</p>
    <div className="book"><div><div className="flex gap-5 items-start"><Avatar i={p.avatar} size={112} /><dl className="m-0 grid gap-2"><div><dt className="muted text-sm">Name</dt><dd className="m-0 text-xl font-semibold">{p.name}</dd></div><div><dt className="muted text-sm">Standing</dt><dd className="m-0 font-semibold">{titleOf(levelOf(p.xp).level)}, level {levelOf(p.xp).level}</dd></div><div><dt className="muted text-sm">First stamped</dt><dd className="m-0 font-semibold">{n ? new Date(first).toLocaleDateString() : 'Not yet'}</dd></div></dl></div><div className="mrz absolute left-6 right-6 bottom-6" aria-hidden="true">P&lt;ARC{code}{'<'.repeat(40)}<br />{String(p.xp).padStart(9, '0')}&lt;{n}ARC{'<'.repeat(40)}</div></div>
      <div className="stamps">{GAMES.map((q, i) => <div key={q.id} style={i === 4 ? { gridColumn: '1 / -1', marginTop: -20 } : undefined}><Stamp id={q.id} at={p.stamps[q.id]} size={i === 4 ? 160 : 172} /></div>)}</div></div>

    <section className="mt-20" id="story" style={{ scrollMarginTop: 80 }}><h2 className="text-4xl" style={{ marginBottom: 24 }}>Origins</h2><WorldMap active={sel} done={Object.keys(p.stamps) as GameId[]} onPick={setSel} />
      <div className="tabs mt-6" role="group" aria-label="Places">{GAMES.map((q) => <button key={q.id} aria-pressed={sel === q.id} className="btn small" style={sel === q.id ? { background: q.color, color: '#12062b' } : undefined} onClick={() => setSel(q.id)}>{q.place}</button>)}</div>
      <article className="mt-6 grid lg:grid-cols-[1.5fr_1fr] gap-10 p-7 md:p-10" style={{ background: g.deep }} aria-live="polite"><div><p style={{ color: g.color }} className="font-semibold">{g.country}, {g.year}</p><h3 className="text-[clamp(26px,3.4vw,42px)] mt-2">{g.story.head}</h3>{g.story.body.map((b) => <p key={b} className="mt-5 max-w-[66ch]">{b}</p>)}<p className="mt-6 text-sm">Sources: {g.story.sources.map(([t, u], i) => <span key={u}>{i > 0 && ', '}<a href={u} target="_blank" rel="noreferrer" style={{ color: '#fff' }}>{t}</a></span>)}</p></div><div className="grid content-start gap-5"><div style={{ aspectRatio: '3/2' }}><PostcardArt id={sel} /></div><button className="btn go" style={{ background: g.color, color: '#12062b' }} onClick={() => go('/play/' + sel)}>Play</button></div></article></section>

    <section className="mt-20"><h2 className="text-4xl">Postcards</h2><p className="muted mt-3 mb-7">Rate 500 in a game to earn its card.</p><div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">{GAMES.map((q) => p.postcards[q.id] ? <button key={q.id} className={`postcard ${flip === q.id ? 'flip' : ''}`} aria-label={`${q.place} postcard. ${flip === q.id ? 'Turn to the picture' : 'Turn over'}`} onClick={() => setFlip(flip === q.id ? null : q.id)}><div><div className="face"><PostcardArt id={q.id} /></div><div className="face back"><p className="font-semibold">{q.postcard}</p><p className="mt-2">{q.story.link}</p><div className="absolute right-3 bottom-3"><Icon id={q.id} size={40} color="#b01464" light="#efe6cf" /></div></div></div></button> : <div key={q.id} className="grid place-content-center text-center p-6" style={{ aspectRatio: '3/2', border: '3px dashed var(--line)' }}><p className="font-semibold">{q.place}</p><p className="muted text-sm mt-1">{p.games[q.id].bestNorm} of 500</p></div>)}</div></section></div>;
}
