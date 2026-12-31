import { useState } from 'react';
import { GAMES, type GameId } from '../data/games';
import { Globe } from '../ui/Globe';
import { WorldMap } from '../ui/WorldMap';
import { Avatar, Counter, Icon, Preview, click, fmt } from '../ui/bits';
import { Stamp } from '../ui/art';
import { go, link } from '../ui/router';
import { useStore } from '../state/store';
import { ACHIEVEMENTS, completion, dailyChallenges, levelOf, overall, plays, titleOf, weeklyChallenge, type Challenge } from '../state/progression';

export function Home() {
  const { player, board } = useStore(), [open, setOpen] = useState<GameId>('invaders'), [hits, setHits] = useState(0);
  const lv = levelOf(player.xp), ranks = overall(board).slice(0, 3), n = plays(player);
  return <>
    <section className="hero"><Globe onHit={setHits} /><div className="wrap copy"><h1>One World.<br />Infinite Play.</h1><p className="text-lg md:text-xl mt-6 max-w-[34ch]">Five iconic games. Different cultures. One extraordinary arcade.</p><div className="flex flex-wrap items-center gap-4 mt-8"><a className="btn go" {...link('/arcade')}>Enter the Arcade</a><a className="btn" {...link('/tour')}>Start the world tour</a></div><p className="px mt-6 text-lg muted hidden md:block" aria-live="polite">{hits ? `${hits} shot down` : 'Move to steer, click to shoot'}</p></div></section>

    <section className="wrap py-24" aria-labelledby="street"><h2 id="street" className="text-[clamp(30px,4.6vw,58px)]" style={{ marginBottom: 32 }}>Pick a game</h2>
      <div className="street">{GAMES.map((g) => <article key={g.id} className={`sign-item ${open === g.id ? 'open' : ''}`} style={{ '--g': g.color, '--g-deep': g.deep } as any}><button className="sign-tab" aria-expanded={open === g.id} aria-controls={`s-${g.id}`} onClick={() => { click(); setOpen(g.id); }}><span className="sign">{g.name}</span><Icon id={g.id} size={38} color={open === g.id ? '#12062b' : undefined} light={open === g.id ? 'rgba(255,255,255,.8)' : '#fff'} /></button>
        <div className="sign-body" id={`s-${g.id}`}>{open === g.id && <><Preview id={g.id} /><div className="sign-info"><p className="font-semibold" style={{ color: g.color }}>{g.country}, {g.year}</p><p className="text-xl md:text-2xl font-semibold mt-1 max-w-[30ch] leading-snug">{g.tagline}</p><div className="flex flex-wrap items-center gap-4 mt-5"><button className="btn go" style={{ background: g.color }} onClick={() => go('/play/' + g.id)}>Play</button><span className="px text-lg">{player.games[g.id].best ? `Your best: ${fmt(player.games[g.id].best)}` : 'No score yet'}</span></div></div></>}</div></article>)}</div></section>

    <section className="bulbs"><div className="py-16"><div className="wrap grid lg:grid-cols-[1fr_1.5fr] gap-10 items-center"><div><h2 className="text-[clamp(32px,4.4vw,56px)]">Around the World in Five Games</h2><p className="mt-5 text-lg">Five stops. 90 seconds each. One score.</p><a className="btn go mt-7" {...link('/tour')}>Board the tour</a></div><WorldMap done={Object.keys(player.stamps) as GameId[]} reached={5} onPick={(g) => go('/passport/' + g)} /></div></div></section>

    <section className="wrap py-24 grid lg:grid-cols-[1.35fr_1fr] gap-x-14 gap-y-16"><div><h2 className="text-4xl">Today’s challenges</h2><div className="mt-6"><Challenges /></div></div>
      <div><div className="flex items-center gap-4"><Avatar i={player.avatar} size={72} /><div><h2 className="text-2xl">{player.name}</h2><p className="muted">{titleOf(lv.level)}, level {lv.level}</p></div></div><div className="bar mt-5" role="progressbar" aria-label="Progress to next level" aria-valuenow={lv.into} aria-valuemax={lv.need}><i style={{ width: `${(lv.into / lv.need) * 100}%` }} /></div>
        {n ? <dl className="grid grid-cols-3 gap-4 mt-7">{([['Games played', n], ['Badges', Object.keys(player.achievements).length], ['Arcade complete', completion(player)]] as const).map(([k, v]) => <div key={k}><dd className="text-4xl m-0"><Counter to={v} />{k === 'Arcade complete' && <span className="px">%</span>}</dd><dt className="muted text-sm">{k}{k === 'Badges' && ` of ${ACHIEVEMENTS.length}`}</dt></div>)}</dl> : <p className="mt-6">Play a game to start your record.</p>}
        <h3 className="text-xl mt-10 mb-3">Top of this arcade</h3>{ranks.length ? <ol className="m-0 p-0 list-none">{ranks.map((r, i) => <li key={r.player} className="flex items-center gap-3 py-2"><span className="px text-2xl w-6">{i + 1}</span><Avatar i={r.avatar} size={34} /><span>{r.name}</span><span className="px text-xl ml-auto">{fmt(r.total)}</span></li>)}</ol> : <p className="muted">No scores yet.</p>}<a className="inline-block mt-3" {...link('/ranks')}>See all rankings</a></div></section>

    <section className="wrap pb-24"><div className="book"><div className="flex flex-col justify-center"><h2 className="text-[clamp(30px,4vw,48px)]">Your arcade passport</h2><p className="mt-5">Play a game, earn its stamp.</p><a className="btn mt-7 self-start" style={{ background: '#2b2347' }} {...link('/passport')}>Open the passport</a></div><div className="stamps">{GAMES.slice(0, 4).map((g) => <Stamp key={g.id} id={g.id} at={player.stamps[g.id]} size={164} />)}</div></div></section>
  </>;
}
export function Challenges() {
  const p = useStore((s) => s.player), d = new Date(), row = (c: Challenge, weekly = false) => { const ok = !!p.challenges[c.id], g = GAMES.find((x) => x.id === c.game)!; return <li key={c.id} className="flex items-center gap-4 p-4 mb-2" style={{ background: weekly ? 'var(--raise)' : 'var(--deep)' }}><Icon id={c.game} size={40} /><div className="min-w-0"><p className="font-semibold">{c.text}</p><p className="muted text-sm">{g.name}{weekly && ', all week'}, {c.xp} XP</p></div>{ok ? <span className="ml-auto px text-lg" style={{ color: 'var(--d)' }}>Done</span> : <a className="btn small ml-auto" aria-label={`Play ${g.name}`} {...link('/play/' + c.game)}>Play</a>}</li>; };
  return <ul className="m-0 p-0 list-none">{dailyChallenges(d).map((c) => row(c))}{row(weeklyChallenge(d), true)}</ul>;
}
export function Arcade() {
  const p = useStore((s) => s.player);
  return <div className="wrap py-14"><h1 className="text-[clamp(38px,6vw,76px)]" style={{ marginBottom: 32 }}>Arcade</h1>
    <div className="bento">{GAMES.map((g, i) => <a key={g.id} className={`tile t${i}`} style={{ '--g': g.color, '--g-deep': g.deep } as any} {...link('/play/' + g.id)}><Preview id={g.id} /><div className="in"><h3>{g.name}</h3><p className="mt-2 text-[15px]">{`${g.country}, ${g.year.toLowerCase()}`}</p><p className="px text-lg mt-1" style={{ color: g.color }}>{p.games[g.id].best ? `Best ${fmt(p.games[g.id].best)}` : 'Not played yet'}</p></div></a>)}</div>
    <div className="grid lg:grid-cols-2 gap-12 mt-16"><div><h2 className="text-3xl mb-5">Challenges</h2><Challenges /></div><div className="panel self-start"><h2 className="text-3xl">Play all five in one go</h2><a className="btn go mt-6" {...link('/tour')}>Start the tour</a><p className="muted mt-6 text-sm"><a {...link('/booth')}>Booth mode for events</a></p></div></div></div>;
}
