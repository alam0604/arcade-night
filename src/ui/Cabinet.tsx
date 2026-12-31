import { useCallback, useEffect, useRef, useState } from 'react';
import { DIFFICULTY, GAME, GAMES, type GameId } from '../data/games';
import { H, W, type Action, type BaseGame } from '../engine/base';
import { audio } from '../engine/audio';
import { Loop } from '../engine/loop';
import { nextPhase, type Phase, type PhaseEvent } from '../engine/session';
import { useStore } from '../state/store';
import type { Outcome, Result } from '../state/progression';
import { Confetti, Counter, Glyph, Icon, clock, fmt, useReduced } from './bits';
import { Stamp } from './art';
import { ShareDialog, challengeLink } from './share';
import { go } from './router';

export interface Leg { seconds: number; index: number; total: number; difficulty?: 0 | 1 | 2; onDone: (r: Result, o: Outcome | null) => void; onQuit: () => void; booth?: boolean }
const keyName = (k: string) => k.replace(/^Key|^Digit/, '').replace('Arrow', '').replace('ShiftLeft', 'Shift');
const now = () => Date.now();
const focusQuietly = (el: HTMLElement | null) => { if (el && !el.dataset.f) { el.dataset.f = '1'; el.focus({ preventScroll: true }); } };

export function Cabinet({ id, leg, beat }: { id: GameId; leg?: Leg; beat?: { score: number; by: string } | null }) {
  const meta = GAME[id], reduced = useReduced(), S = useStore(), { settings, difficulty } = S;
  const [phase, setPhase] = useState<Phase>('brief'), [mode, setMode] = useState(meta.modes[0].id), [res, setRes] = useState<{ r: Result; o: Outcome | null } | null>(null), [share, setShare] = useState(false), [full, setFull] = useState(false), [err, setErr] = useState(false), [loading, setLoading] = useState(false);
  const cv = useRef<HTMLCanvasElement>(null), root = useRef<HTMLDivElement>(null), game = useRef<BaseGame | null>(null), loop = useRef<Loop | null>(null), ph = useRef<Phase>('brief'), keys = useRef(settings.keys), caps = useRef<HTMLDivElement>(null), endAt = useRef(0), best = S.player.games[id].best;
  const hud = useRef<Record<string, HTMLElement | null>>({}); const h = (k: string) => (el: HTMLElement | null) => { hud.current[k] = el; };
  keys.current = settings.keys;
  const diff = leg ? leg.difficulty ?? 1 : difficulty;

  const send = useCallback((e: PhaseEvent) => { const n = nextPhase(ph.current, e); if (n !== ph.current) { ph.current = n; setPhase(n); } return n; }, []);
  const paintHud = useCallback((g: BaseGame) => {
    const put = (k: string, v: string) => { for (const n of [k, 'm-' + k]) { const el = hud.current[n]; if (el && el.textContent !== v) el.textContent = v; } };
    put('score', fmt(g.score)); put('combo', String(g.combo)); put('level', String(g.level)); put('lives', g.showLives ? (g.lives > 5 ? `${g.lives}` : '♥'.repeat(Math.max(0, g.lives))) : ''); put('note', g.note); put('time', g.timeLeft !== null ? clock(Math.ceil(g.timeLeft)) : clock(g.elapsed));
    if (beat) put('beat', g.score > beat.score ? 'Beaten!' : `${fmt(beat.score - g.score)} to go`);
  }, [beat]);

  const finish = useCallback((g: BaseGame) => {
    loop.current?.stop(); send('finish'); audio.music(null);
    const friendly = mode === 'two'; const r: Result = { game: id, mode, difficulty: diff, score: Math.floor(g.score), seconds: Math.round(g.elapsed), maxCombo: g.maxCombo, level: g.level, won: g.won, stats: { ...g.stats }, at: now(), tour: !!leg, friendly };
    const o = leg?.booth ? null : S.record(r, leg?.seconds); if (o?.stamp) audio.sfx('stamp'); setRes({ r, o });
  }, [id, mode, diff, leg]);

  const start = useCallback(async () => {
    audio.unlock(); setErr(false); setLoading(true); let G; try { G = (await meta.load()).default; await document.fonts?.ready; } catch { setErr(true); setLoading(false); return; } setLoading(false); if (!cv.current) return;
    loop.current?.stop(); setRes(null); S.sawTutorial(id);
    const low = settings.effects === 'low' || (settings.effects === 'auto' && (navigator.hardwareConcurrency ?? 8) <= 4), timeLimit = leg?.seconds ?? meta.modes.find((m) => m.id === mode)?.seconds;
    const g = (game.current = new G({ mode, difficulty: diff, timeLimit }, { sfx: audio.sfx, quality: low ? 0.5 : 1, reduced, rng: Math.random })); if (import.meta.env.DEV) (window as any).__arcadia = g;
    const c = cv.current.getContext('2d', { alpha: false })!; let tick = 0; endAt.current = 0;
    const l = new Loop((dt) => g.step(dt), () => {
      const el = cv.current; if (!el) return; const dpr = Math.min(low ? 1.25 : 2, devicePixelRatio || 1), w = Math.round(el.clientWidth * dpr), hh = Math.round(el.clientHeight * dpr); if (w && (el.width !== w || el.height !== hh)) { el.width = w; el.height = hh; }
      c.setTransform(el.width / W, 0, 0, el.height / H, 0, 0); g.render(c); if (tick++ % 6 === 0) { paintHud(g); if (settings.effects === 'auto' && l.frameMs > 24 && g.parts.quality > 0.25) g.parts.quality *= 0.9; }
      if (g.over) { endAt.current ||= performance.now(); if (performance.now() - endAt.current > (reduced ? 400 : 1300)) finish(g); }
    });
    loop.current = l; if (ph.current === 'brief') send('start'); else send('restart'); l.start(); audio.music(id); cv.current.focus({ preventScroll: true });
  }, [meta, mode, diff, settings.effects, reduced, finish, leg, id]);

  const pause = useCallback((hidden = false) => { if (ph.current !== 'playing' || game.current?.over) return; loop.current?.stop(); game.current?.releaseAll(); send(hidden ? 'hidden' : 'pause'); audio.suspend(); }, []);
  const resume = useCallback(() => { audio.resume(); send('resume'); loop.current?.start(); cv.current?.focus({ preventScroll: true }); }, []);
  const toggleFull = useCallback(() => { const el = root.current; if (!el) return; if (document.fullscreenElement) { void document.exitFullscreen(); return; } setFull((v) => { if (!v) el.requestFullscreen?.().catch(() => {}); return !v; }); }, []);

  useEffect(() => {
    const onFs = () => { if (!document.fullscreenElement) setFull(false); };
    const hide = () => { if (document.hidden) pause(true); }, blur = () => pause(true);
    const act = (code: string) => (Object.keys(keys.current) as Action[]).find((a) => keys.current[a].includes(code));
    const lit = (code: string, on: boolean) => caps.current?.querySelectorAll<HTMLElement>(`[data-k="${code}"]`).forEach((e) => e.classList.toggle('hit', on));
    const down = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement; if (t.closest?.('input,select,textarea,dialog') || e.metaKey || e.ctrlKey || e.altKey) return; lit(e.code, true);
      if (e.code === 'Escape' || e.code === 'KeyP') { if (ph.current === 'playing') { e.preventDefault(); pause(); } else if (ph.current === 'paused' && !e.repeat) { e.preventDefault(); resume(); } return; }
      if (e.code === 'KeyF' && !e.repeat) { toggleFull(); return; } if (e.code === 'KeyM' && !e.repeat) { S.setSettings({ muted: !useStore.getState().settings.muted }); return; }
      if (ph.current !== 'playing') return; if (t.closest?.('button,a') && (e.code === 'Space' || e.code === 'Enter')) return; const a = act(e.code); if (a) { e.preventDefault(); if (!e.repeat) game.current?.action(a, true); }
    };
    const up = (e: KeyboardEvent) => { lit(e.code, false); const a = act(e.code); if (a) game.current?.action(a, false); };
    document.addEventListener('visibilitychange', hide); window.addEventListener('blur', blur); window.addEventListener('keydown', down); window.addEventListener('keyup', up); document.addEventListener('fullscreenchange', onFs);
    return () => { document.removeEventListener('visibilitychange', hide); window.removeEventListener('blur', blur); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); document.removeEventListener('fullscreenchange', onFs); };
  }, [pause, resume, toggleFull]);
  useEffect(() => () => { loop.current?.stop(); game.current = null; audio.resume(); audio.music(null); }, []);

  const at = (e: React.PointerEvent): [number, number] => { const r = cv.current!.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
  const ptr = (k: 'down' | 'move' | 'up') => (e: React.PointerEvent) => { if (ph.current !== 'playing') return; if (k === 'down') { cv.current!.setPointerCapture(e.pointerId); } game.current?.pointer(k, ...at(e)); };
  const TKey = ({ a, label, glyph, style }: { a: Action; label: string; glyph?: string; style?: React.CSSProperties }) => <button className="tkey" style={{ padding: '0 18px', ...style }} aria-label={label} onContextMenu={(e) => e.preventDefault()} onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); e.currentTarget.classList.add('held'); if (ph.current === 'playing') game.current?.action(a, true); }} onPointerUp={(e) => { e.currentTarget.classList.remove('held'); game.current?.action(a, false); }} onPointerCancel={(e) => { e.currentTarget.classList.remove('held'); game.current?.action(a, false); }}>{glyph ?? label}</button>;
  const Tools = () => <div className="flex gap-1">{phase === 'playing' ? <button className="icon-btn" aria-label="Pause" onClick={() => pause()}><Glyph n="pause" /></button> : phase === 'paused' ? <button className="icon-btn" aria-label="Resume" onClick={resume}><Glyph n="play" /></button> : null}<button className="icon-btn" aria-label={settings.muted ? 'Turn sound on' : 'Mute'} aria-pressed={settings.muted} onClick={() => S.setSettings({ muted: !settings.muted })}><Glyph n={settings.muted ? 'mute' : 'sound'} /></button><button className="icon-btn" aria-label="Full screen" onClick={toggleFull}><Glyph n="full" /></button><button className="icon-btn" aria-label="Settings" onClick={() => { pause(); S.set({ dialog: 'settings' }); }}><Glyph n="gear" /></button></div>;
  const quit = () => { if (leg) leg.onQuit(); else go('/arcade'); };
  const next = GAMES[(GAMES.findIndex((g) => g.id === id) + 1) % GAMES.length], win = res && ((res.o?.newBest && res.o.prevBest > 0) || res.o?.stamp || (res.r.won && !leg)), noLives = id === 'carrom' || id === 'blockverse';
  const g0 = meta.steps;

  return <div ref={root} className={`cab ${full ? 'full' : ''} ${meta.pad ? '' : 'nopad'}`} style={{ '--g': meta.color, '--g-deep': meta.deep } as any}>
    <aside className="side hud" style={{ justifySelf: 'end', width: 210 }}>
      <button className="btn small mb-7" onClick={quit}><Glyph n="back" size={18} />{leg ? 'Leave the tour' : 'Arcade'}</button>
      <dl><dt>Score</dt><dd className="big" ref={h('score')}>0</dd>{!leg && <><dt>Your best</dt><dd>{fmt(best)}</dd></>}{beat && <><dt>{beat.by}’s {fmt(beat.score)}</dt><dd ref={h('beat')}>{fmt(beat.score)} to go</dd></>}<dt>Time</dt><dd ref={h('time')}>0:00</dd><dt>Chain</dt><dd ref={h('combo')}>0</dd></dl>
    </aside>
    <div style={{ minWidth: 0 }}>
      <div className="mobile-hud hud mb-3"><button className="icon-btn" aria-label="Leave" onClick={quit}><Glyph n="back" /></button><div className="px text-3xl" ref={h('m-score')}>0</div><div className="px muted" ref={h('m-time')} /><div className="px" style={{ color: meta.color }} ref={h('m-lives')} /><div className="ml-auto"><Tools /></div></div>
      <div className="screen">
        <canvas ref={cv} className="game" tabIndex={0} width={W} height={H} role="application" aria-label={`${meta.name} game screen. ${meta.keys.map(([a, t]) => `${settings.keys[a].map(keyName).join(' or ')}: ${t}`).join('. ')}`} onPointerDown={ptr('down')} onPointerMove={ptr('move')} onPointerUp={ptr('up')} onPointerCancel={ptr('up')} style={{ background: meta.deep }} />
        {phase === 'brief' && <div className="over"><div><Icon id={id} size={52} /><h1 className="text-[34px] mt-3">{meta.name}</h1><p className="muted mt-2">{leg ? `Stop ${leg.index + 1} of ${leg.total}, ${meta.place}. You have ${leg.seconds} seconds.` : meta.tagline}</p>{beat && <p className="mt-3" style={{ color: '#ffd98a' }}>{beat.by} says they scored {fmt(beat.score)}. Beat it.</p>}</div>
          {!leg && <div className="mt-5 grid gap-2" role="radiogroup" aria-label="Mode">{meta.modes.map((m) => <button key={m.id} role="radio" aria-checked={mode === m.id} className={`btn small ${mode === m.id ? 'on' : ''}`} style={{ justifyContent: 'space-between' }} onClick={() => setMode(m.id)}><span>{m.name}</span><span className="text-[13px] font-normal opacity-80 hidden sm:inline">{m.blurb}</span></button>)}</div>}
          {!leg && mode !== 'two' && <div className="flex gap-2 mt-3" role="radiogroup" aria-label="Difficulty">{DIFFICULTY.map((d, i) => <button key={d} role="radio" aria-checked={difficulty === i} className={`btn small flex-1 ${difficulty === i ? 'on' : ''}`} onClick={() => S.set({ difficulty: i as 0 | 1 | 2 })}>{d}</button>)}</div>}
          <Tutorial steps={g0} short={!!leg} caps={caps} rows={meta.keys.map(([a, t]) => [settings.keys[a], t])} />
          <div className="mt-5"><button className="btn go w-full" ref={focusQuietly} disabled={loading} onClick={start}>{loading ? 'Loading' : 'Start'}</button>{err && <p className="mt-3" role="alert">The game did not download. Check your connection and press Start again.</p>}</div></div>}
        {phase === 'paused' && <div className="over" role="dialog" aria-label="Paused"><h2 className="text-4xl">Paused</h2><p className="muted mt-3">Nothing moves until you come back.</p><div className="grid gap-3 mt-7"><button className="btn go" autoFocus onClick={resume}>Resume</button>{!leg && <button className="btn" onClick={() => { audio.resume(); void start(); }}>Restart</button>}<button className="btn" onClick={() => S.set({ dialog: 'settings' })}>Settings</button><button className="btn" onClick={quit}>{leg ? 'Leave the tour' : 'Back to the arcade'}</button></div></div>}
        {phase === 'over' && res && <div className="over" aria-live="polite">{win && <Confetti />}
          <div><h2 className="text-[32px]" style={{ color: win ? '#ffd98a' : undefined }}>{res.r.friendly ? 'Good game' : (res.r.stats.wins ?? 0) > 0 ? 'Board won' : res.o?.newBest ? (res.o.prevBest > 0 ? 'New record' : 'On the board') : res.r.won ? 'Time' : 'Game over'}</h2><div className="text-[84px] leading-none mt-3">{<Counter to={res.r.score} />}</div>
            {res.o && !res.r.friendly && <p className="muted mt-3">Rated <b className="text-white">{res.o.norm}</b> of 1,000{!leg && !res.o.newBest && <>. Your best is {fmt(best)}</>}{res.o.newBest && res.o.prevBest > 0 && <>. Up from {fmt(res.o.prevBest)}</>}</p>}{res.r.friendly && <p className="muted mt-3">Two-player boards stamp your passport but stay out of the rankings.</p>}</div>
          <div className="px flex flex-wrap gap-x-6 gap-y-1 mt-4 text-lg">{res.r.maxCombo > 1 && <span>Best chain {res.r.maxCombo}</span>}<span>Level {res.r.level}</span><span>{clock(res.r.seconds)}</span>{res.o && <span style={{ color: '#7dffc9' }}>+{res.o.xp} XP</span>}</div>
          {res.o?.stamp && <div className="mt-4 flex items-center gap-4 p-3" style={{ background: '#efe6cf', color: '#2b2347' }}><Stamp id={id} at={res.r.at} size={118} animate /><p className="font-semibold">Passport stamped. {meta.place} is on your map.</p></div>}
          {leg ? <button className="btn go mt-6" autoFocus onClick={() => leg.onDone(res.r, res.o)}>{leg.index + 1 < leg.total ? 'Travel on' : 'See your result'}</button> : <div className="grid gap-3 mt-6"><button className="btn go" autoFocus onClick={start}>Play again</button><div className="grid grid-cols-2 gap-3"><button className="btn small" onClick={() => setShare(true)}>Challenge a friend</button><button className="btn small" onClick={() => send('brief')}>Change mode</button><button className="btn small" onClick={() => go('/passport/' + id)}>Read its story</button><button className="btn small" onClick={() => go('/play/' + next.id)}>Next: {next.place}</button></div></div>}
        </div>}
      </div>
    </div>
    <aside className="side" style={{ width: 230 }}><div className="hud"><dl><dt>Level</dt><dd ref={h('level')}>1</dd>{!noLives && <><dt>Lives</dt><dd ref={h('lives')} style={{ color: meta.color, minHeight: 40 }}>♥♥♥</dd></>}<dt>Now</dt><dd ref={h('note')} style={{ fontSize: 24, minHeight: 54 }}>Ready</dd></dl></div><Tools /><ul className="mt-5 grid gap-2 text-sm muted">{meta.keys.map(([a, t]) => <li key={a} className="flex gap-2 items-center"><span className="kbd">{keyName(settings.keys[a][0])}</span>{t}</li>)}<li className="flex gap-2 items-center"><span className="kbd">P</span>Pause</li></ul></aside>
    <div className={`touch ${settings.leftHanded ? 'left' : ''}`}>{phase === 'playing' && <>{meta.pad ? <div className="dpad"><span /><TKey a="up" label="Up" glyph="▲" style={{ padding: 0 }} /><span /><TKey a="left" label="Left" glyph="◀" style={{ padding: 0 }} /><TKey a="down" label="Down" glyph="▼" style={{ padding: 0 }} /><TKey a="right" label="Right" glyph="▶" style={{ padding: 0 }} /></div> : <p className="muted text-sm">{id === 'carrom' ? 'Pull back from the striker, then let go' : 'Drag anywhere on the screen'}</p>}<div className="flex gap-2 flex-wrap justify-end">{meta.touch.map((t) => <TKey key={t.a} {...t} />)}</div></>}</div>
    {share && res && <ShareDialog onClose={() => setShare(false)} data={{ icon: id, title: meta.name, big: fmt(res.r.score), unit: 'points', line: `${DIFFICULTY[res.r.difficulty]}, best chain ${res.r.maxCombo}, ${clock(res.r.seconds)}`, color: meta.color, link: challengeLink(id, res.r.score, S.player.name), text: `I scored ${fmt(res.r.score)} in ${meta.name} on ARCADIA. Your turn:` }} />}
  </div>;
}
function Tutorial({ steps, rows, caps, short }: { steps: { title: string; text: string }[]; rows: [string[], string][]; caps: React.RefObject<HTMLDivElement | null>; short: boolean }) {
  const [i, set] = useState(0), s = steps[i];
  return <div className="mt-5 p-4" style={{ background: 'var(--deep)' }}><div className="flex justify-between items-start gap-3" aria-live="polite"><div><h3 className="text-lg">{s.title}</h3><p className="text-[15px] mt-2 muted">{s.text}</p></div><button className="btn small" style={{ background: 'var(--raise)', flex: 'none' }} onClick={() => set((i + 1) % steps.length)}>{i + 1}/{steps.length} Next</button></div>
    {!short && <div ref={caps} className="hidden sm:flex flex-wrap gap-x-4 gap-y-2 mt-4 text-[13px]"><p className="muted w-full">Try the keys. They light up when they register.</p>{rows.map(([k, t]) => <span key={t} className="flex items-center gap-2"><kbd className="kbd" data-k={k[0]}>{keyName(k[0])}</kbd>{t}</span>)}</div>}</div>;
}
