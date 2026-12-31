import { ENDLESS } from '../data/edition';
import { useState } from 'react';
import { GAMES, type GameId } from '../data/games';
import { Globe } from '../ui/Globe';
import { WorldMap } from '../ui/WorldMap';
import { Marquee } from '../ui/Twinkle';
import { Avatar, Counter, Icon, Preview, click, fmt } from '../ui/bits';
import { Stamp } from '../ui/art';
import { go, link } from '../ui/router';
import { useStore } from '../state/store';
import { dailyChallenges, levelOf, plays, titleOf, weeklyChallenge, type Challenge } from '../state/progression';

export function Home() {
  const { player } = useStore(), [open, setOpen] = useState<GameId>('invaders');
  const lv = levelOf(player.xp), n = plays(player);
  return <>
    <section className="hero"><Globe /><div className="wrap copy"><h1>One World.<br />Infinite Play.</h1><p className="text-base mt-5 max-w-[34ch]">{ENDLESS ? 'Seven games. One endless run each.' : 'Seven games. Seven places. One arcade.'}</p><div className="flex flex-wrap items-center gap-4 mt-8"><a className="btn go" {...link('/arcade')}>Enter the Arcade</a>{!ENDLESS && <a className="btn" {...link('/tour')}>World tour</a>}</div></div></section>

    <section className="wrap py-16" aria-labelledby="street"><h2 id="street" className="text-[clamp(24px,3.2vw,36px)]" style={{ marginBottom: 32 }}>Pick a game</h2>
      <div className="street">{GAMES.map((g) => <article key={g.id} className={`sign-item ${open === g.id ? 'open' : ''}`} style={{ '--g': g.color, '--g-deep': g.deep } as any}><button className="sign-tab" aria-expanded={open === g.id} aria-controls={`s-${g.id}`} onClick={() => { click(); setOpen(g.id); }}><span className="sign">{g.name}</span><Icon id={g.id} size={32} color={open === g.id ? '#12062b' : undefined} light={open === g.id ? 'rgba(255,255,255,.8)' : '#fff'} /></button>
        <div className="sign-body" id={`s-${g.id}`}>{open === g.id && <><Preview id={g.id} /><div className="sign-info"><p className="font-semibold" style={{ color: g.color }}>{g.country}, {g.year}</p><div className="flex flex-wrap items-center gap-4 mt-5"><button className="btn go" style={{ background: g.color }} onClick={() => go('/play/' + g.id)}>Play</button><span className="px text-lg">{player.games[g.id].best ? fmt(player.games[g.id].best) : ''}</span></div></div></>}</div></article>)}</div></section>

    {!ENDLESS && <Marquee><div className="py-16"><div className="wrap grid lg:grid-cols-[1fr_1.5fr] gap-10 items-center"><div><h2 className="text-[clamp(24px,3.1vw,35px)]">World tour</h2><a className="btn go mt-7" {...link('/tour')}>Start</a></div><WorldMap done={Object.keys(player.stamps) as GameId[]} reached={GAMES.length} twinkle onPick={(g) => go('/passport/' + g)} /></div></div></Marquee>}

    <section className="wrap py-16 flex flex-wrap items-center gap-x-10 gap-y-5"><a className="flex items-center gap-4 no-underline" style={{ color: 'var(--text)' }} {...link('/profile')}><Avatar i={player.avatar} size={52} /><span><b className="block">{player.name}</b><span className="muted text-sm">{titleOf(lv.level)}{!ENDLESS && `, level ${lv.level}`}</span></span></a><dl className="flex gap-8 m-0">{([['Games', n], ['Badges', Object.keys(player.achievements).length], ['Stamps', Object.keys(player.stamps).length]] as const).map(([k, v]) => <div key={k}><dd className="text-2xl m-0"><Counter to={v} /></dd><dt className="muted text-[13px]">{k}</dt></div>)}</dl><div className="flex gap-3 md:ml-auto"><a className="btn small" {...link('/arcade')}>Challenges</a><a className="btn small" {...link('/ranks')}>Rankings</a></div></section>

    <section className="wrap pb-24"><div className="book"><div className="flex flex-col justify-center"><h2 className="text-[clamp(24px,2.8vw,30px)]">Passport</h2><a className="btn mt-7 self-start" style={{ background: '#2b2347' }} {...link('/passport')}>Open</a></div><div className="stamps">{GAMES.slice(0, 4).map((g) => <Stamp key={g.id} id={g.id} at={player.stamps[g.id]} size={164} />)}</div></div></section>
  </>;
}
export function Challenges() {
  const p = useStore((s) => s.player), d = new Date(), row = (c: Challenge, weekly = false) => { const ok = !!p.challenges[c.id], g = GAMES.find((x) => x.id === c.game)!; return <li key={c.id} className="flex items-center gap-4 p-4 mb-2" style={{ background: weekly ? 'var(--raise)' : 'var(--deep)' }}><Icon id={c.game} size={40} /><div className="min-w-0"><p className="font-semibold">{c.text}</p><p className="muted text-sm">{weekly ? 'This week, ' : ''}{c.xp} XP</p></div>{ok ? <span className="ml-auto px text-lg" style={{ color: 'var(--d)' }}>Done</span> : <a className="btn small ml-auto" aria-label={`Play ${g.name}`} {...link('/play/' + c.game)}>Play</a>}</li>; };
  return <ul className="m-0 p-0 list-none">{dailyChallenges(d).map((c) => row(c))}{row(weeklyChallenge(d), true)}</ul>;
}
export function Arcade() {
  const p = useStore((s) => s.player);
  return <div className="wrap py-14"><h1 className="text-[clamp(27px,4.2vw,47px)]" style={{ marginBottom: 32 }}>Arcade</h1>
    <div className="bento">{GAMES.map((g, i) => <a key={g.id} className={`tile t${i}`} style={{ '--g': g.color, '--g-deep': g.deep } as any} {...link('/play/' + g.id)}><Preview id={g.id} /><div className="in"><h3>{g.name}</h3><p className="mt-2 text-[15px]">{`${g.country}, ${g.year.toLowerCase()}`}</p><p className="px text-lg mt-1" style={{ color: g.color }}>{p.games[g.id].best ? fmt(p.games[g.id].best) : ''}</p></div></a>)}</div>
    <div className="grid lg:grid-cols-2 gap-12 mt-12"><div><h2 className="text-xl mb-5">Challenges</h2><Challenges /></div>{!ENDLESS && <div className="panel self-start"><h2 className="text-xl">World tour</h2><a className="btn go mt-6" {...link('/tour')}>Start</a><p className="muted mt-6 text-sm"><a {...link('/booth')}>Booth mode</a></p></div>}</div></div>;
}
