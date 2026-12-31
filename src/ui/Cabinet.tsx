import { useCallback, useEffect, useRef, useState } from 'react';
import { ENDLESS } from '../data/edition';
import { SLOTS, chosen, loadout, type Slot } from '../data/picks';
import { DIFFICULTY, GAME, GAMES, type GameId } from '../data/games';
import { type Action, type BaseGame, type GameEnv } from '../engine/base';
import { dayKey, hash } from '../state/progression';
import { audio } from '../engine/audio';
import { Loop } from '../engine/loop';
import { nextPhase, type Phase, type PhaseEvent } from '../engine/session';
import type { World } from '../world/world';
import { useStore } from '../state/store';
import type { Outcome, Result } from '../state/progression';
import { Confetti, Counter, Glyph, Icon, clock, fmt, useReduced } from './bits';
import { Stamp } from './art';
import { Portal } from './Portal';
import { FoldTitle, FormIcon, Ribbon } from './Paper';
import { Moons, Pairs } from './Astral';
import { REACTIONS } from '../games/slice';
import { ShareDialog, challengeLink } from './share';
import { go } from './router';

export interface Leg { seconds: number; index: number; total: number; difficulty?: 0 | 1 | 2; onDone: (r: Result, o: Outcome | null) => void; onQuit: () => void; booth?: boolean }
const keyName = (k: string) => k.replace(/^Key|^Digit/, '').replace('Arrow', '').replace('ShiftLeft', 'Shift');
const focusQuietly = (el: HTMLElement | null) => { if (el && !el.dataset.f) { el.dataset.f = '1'; el.focus({ preventScroll: true }); } };
const END: Record<GameId, [string, string]> = { invaders: ['The city holds', 'The city falls'], carrom: ['Board won', 'Board lost'], blockverse: ['Shift complete', 'Machine jammed'], serpent: ['Well grown', 'The grass goes quiet'], prism: ['Lights up', 'Last ball'], slice: ['The stars settle', 'The spell breaks'], wings: ['A graceful landing', 'The paper rests'] };

const openNow = (id: GameId, p: Parameters<Slot['options'][0]['open']>[0]) => (SLOTS[id] ?? []).flatMap((q) => q.options.filter((o) => o.how && o.open(p)).map((o) => o.name));
/** Worlds that dress their own screens: words float in the scene, and the result is drawn inside it. */
const OWN: GameId[] = ['wings', 'slice'];
/** Restarts a one-shot CSS animation. */
const bump = (el: HTMLElement | null | undefined) => { const p = el?.parentElement; if (!p) return; p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump'); };

export function Cabinet({ id, leg, beat }: { id: GameId; leg?: Leg; beat?: { score: number; by: string } | null }) {
  const meta = GAME[id], reduced = useReduced(), S = useStore(), { settings, difficulty } = S;
  const [phase, setPhase] = useState<Phase>('brief'), [mode, setMode] = useState(meta.modes[0].id), [res, setRes] = useState<{ r: Result; o: Outcome | null; fresh?: string[] } | null>(null), [share, setShare] = useState(false), [full, setFull] = useState(false), [ready, setReady] = useState(false), [err, setErr] = useState(false), [flat, setFlat] = useState(false), [look, setLook] = useState(false), [tries, setTries] = useState(0), [film, setFilm] = useState(false), [icons, setIcons] = useState<Record<string, string>>(), filmed = useRef(!!S.tutorials[id] || !!leg);
  const cv = useRef<HTMLCanvasElement>(null), ink = useRef<HTMLCanvasElement>(null), root = useRef<HTMLDivElement>(null), panel = useRef<HTMLDivElement>(null), caps = useRef<HTMLUListElement>(null);
  const game = useRef<BaseGame | null>(null), Game = useRef<any>(null), world = useRef<World | null>(null), loop = useRef<Loop | null>(null), ph = useRef<Phase>('brief'), keys = useRef(settings.keys), endAt = useRef(0), hold = useRef(0), orbit = useRef<[number, number] | null>(null), aspect = useRef(0), best = S.player.games[id].best;
  const hud = useRef<Record<string, HTMLElement | null>>({}); const h = (k: string) => (el: HTMLElement | null) => { hud.current[k] = el; };
  keys.current = settings.keys; const diff = leg ? leg.difficulty ?? 1 : ENDLESS ? 1 : difficulty, hudFace = id === 'prism' ? 'Bungee' : meta.face;

  const send = useCallback((e: PhaseEvent) => { const n = nextPhase(ph.current, e); if (n !== ph.current) { ph.current = n; setPhase(n); } return n; }, []);
  const env = useCallback((q: number): GameEnv => ({ sfx: audio.sfx, quality: q, reduced, rng: Math.random, lift: audio.lift }), [reduced]);
  const make = useCallback((silent: boolean) => { const g: BaseGame = new Game.current({ mode, difficulty: diff, timeLimit: leg?.seconds ?? meta.modes.find((m) => m.id === mode)?.seconds, picks: loadout(id, S.picks, S.player), seed: mode === 'daily' ? hash('paper' + dayKey(new Date())) : undefined }, silent ? { ...env(1), sfx: () => {}, lift: undefined } : env(world.current?.stage.tier.density ?? 1)); const w = world.current; if (w) g.parts.sink = (...a) => w.burst(...a); return g; }, [mode, diff, S.picks, S.player, leg, meta, env]);
  const makeRef = useRef(make); makeRef.current = make;
  // The scene behind the menu shows what is chosen.
  useEffect(() => { if (ph.current !== 'brief' || !Game.current || !game.current) return; const g = (game.current = makeRef.current(true)); for (let i = 0; i < 60; i++) g.step(1 / 120); }, [S.picks]);

  const paintHud = useCallback((g: BaseGame) => {
    const put = (k: string, v: string) => { const el = hud.current[k]; if (el && el.textContent !== v) el.textContent = v; };
    const m = g.meter, mt = hud.current.meter; if (mt) { mt.parentElement!.parentElement!.hidden = m === null; if (m !== null) mt.style.transform = `scaleX(${m.toFixed(3)})`; }
    if (id === 'wings') { const q = g as any, root = hud.current.pw; put('pwScore', fmt(g.score)); put('pwStar', String(q.stars)); put('pwFrag', String(q.frags)); put('pwLives', '◆'.repeat(Math.max(0, Math.min(5, g.lives)))); put('pwTime', g.timeLeft !== null ? clock(Math.ceil(g.timeLeft)) : ''); if (root) { const D = root.dataset; root.style.setProperty('--e', q.energy.toFixed(3)); D.form = q.form; D.low = q.energy < 0.3 ? '1' : '0'; D.hint = q.hint; D.land = String(q.land); if (D.s !== String(q.stars)) { D.s = String(q.stars); bump(hud.current.pwStar); } } }
    if (id === 'slice') { const q = g as any, root = hud.current.as, m = q.meter as number, x = q.chain as number; put('asScore', fmt(g.score)); put('asTime', g.timeLeft !== null ? clock(Math.ceil(g.timeLeft)) : ''); put('asX', x > 1 ? `×${x}` : ''); put('asLives', g.showLives ? '◆'.repeat(Math.max(0, g.lives)) : ''); if (root) { const D = root.dataset; if (D.x !== String(x)) { D.x = String(x); if (x > 1) bump(hud.current.asX); } D.awake = q.awake > 0 ? '1' : '0'; D.late = q.timeLeft !== null && q.timeLeft < 6 ? '1' : '0'; for (let i = 0; i < 7; i++) (hud.current[`m${i}`] as any)?.style.setProperty('--f', Math.max(0, Math.min(1, m * 7 - i)).toFixed(3)); REACTIONS.forEach((R, i) => { const el = hud.current[`p${i}`], n = String(q.stats[R.id] ?? 0); if (!el) return; el.style.setProperty('--a', q.lit(R.need[0]).toFixed(2)); el.style.setProperty('--b', q.lit(R.need[1]).toFixed(2)); if (el.dataset.n !== n) { const first = el.dataset.n === undefined; el.dataset.n = n; if (!first && n !== '0') { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); } } }); } }
    put('score', fmt(g.score)); put('combo', String(g.combo)); put('level', String(g.level)); put('lives', g.showLives ? (g.lives > 5 ? `${g.lives}` : '♥'.repeat(Math.max(0, g.lives))) : ''); put('note', g.note); put('time', g.timeLeft !== null ? clock(Math.ceil(g.timeLeft)) : clock(g.elapsed));
    if (beat) put('beat', g.score > beat.score ? 'Beaten!' : `${fmt(beat.score - g.score)} to go`);
  }, [beat, id]);
  const finish = useCallback((g: BaseGame) => {
    loop.current!.sim = false; send('finish'); audio.music(null); if (!OWN.includes(id)) world.current?.fly('menu', 2.4);
    const friendly = mode === 'two', r: Result = { game: id, mode, difficulty: diff, score: Math.floor(g.score), seconds: Math.round(g.elapsed), maxCombo: g.maxCombo, level: g.level, won: g.won, stats: { ...g.stats }, at: Date.now(), tour: !!leg, friendly };
    const had = openNow(id, useStore.getState().player), o = leg?.booth ? null : useStore.getState().record(r, leg?.seconds); if (o?.stamp) audio.sfx('stamp'); if (g.won || o?.newBest) world.current?.celebrate(); setRes({ r, o, fresh: openNow(id, useStore.getState().player).filter((n) => !had.includes(n)) });
  }, [id, mode, diff, leg]);
  const finishRef = useRef(finish); finishRef.current = finish; const hudRef = useRef(paintHud); hudRef.current = paintHud;

  // Bring up the world once per game, graphics level or retry.
  useEffect(() => {
    let dead = false, w: World | null = null, l: Loop | null = null; setReady(false); setErr(false); const born = performance.now();
    (async () => {
      let mods; try { mods = await Promise.all([meta.load(), flat ? null : meta.world(), flat ? null : import('../world/stage'), document.fonts?.load(`40px "${meta.face}"`).catch(() => 0), document.fonts?.load('40px Bungee').catch(() => 0)]); } catch { if (!dead) setErr(true); return; }
      if (dead || !cv.current) return; Game.current = mods[0].default;
      if (mods[1] && mods[2]) { try { const lv = settings.effects === 'auto' ? mods[2].guessLevel() : settings.effects; w = new mods[1].default(new mods[2].Stage(cv.current, lv, settings.effects === 'auto'), reduced); await w.init(); } catch (e) { console.warn('3D is not available, using the flat version', e); w = null; if (!dead) setFlat(true); return; } if (dead) { w.dispose(); return; } world.current = w; }
      if (ph.current === 'playing' || ph.current === 'paused') { if (game.current && w) { const q = w; game.current.parts.sink = (...a) => q.burst(...a); } } else { const g = (game.current = makeRef.current(true)); for (let i = 0; i < 260; i++) g.step(1 / 120); }
      if (import.meta.env.DEV) (window as any).__world = w;
      const c2 = flat ? cv.current.getContext('2d', { alpha: false }) : null, cx = ink.current?.getContext('2d') ?? null; let n = 0, fitted: BaseGame | null = null;
      l = new Loop((dt) => { if (hold.current > 0) hold.current -= dt; else game.current?.step(dt); }, (dt) => {
        const g = game.current; if (!g) return; const live = ph.current === 'playing', dpr = Math.min(2, devicePixelRatio || 1);
        if (w) {
          const as = w.stage.aspect; if (as && (as !== aspect.current || g !== fitted)) { aspect.current = as; fitted = g; g.fitView(as); w.setView(g); w.reframe(); } w.frame(g, ph.current === 'paused' ? dt * 0.25 : dt); w.stage.adapt(l!.frameMs); const el = ink.current;
          if (el && cx) { const cw = el.clientWidth, ch = el.clientHeight; if (el.width !== Math.round(cw * dpr) || el.height !== Math.round(ch * dpr)) { el.width = Math.round(cw * dpr); el.height = Math.round(ch * dpr); } cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, cw, ch); if (live && !w.flying) { const [a] = w.project(0, g.h / 2), [b] = w.project(g.w, g.h / 2); g.overlay(cx, (x, y) => w!.project(x, y), Math.max(0.5, (b - a) / g.w), `"${hudFace}"`); } }
        } else if (c2 && cv.current) { const el = cv.current, cw = Math.round(el.clientWidth * dpr), ch = Math.round(el.clientHeight * dpr); if (cw && (el.width !== cw || el.height !== ch)) { el.width = cw; el.height = ch; } const k = Math.min(el.width / g.w, el.height / g.h); c2.setTransform(1, 0, 0, 1, 0, 0); c2.fillStyle = '#080414'; c2.fillRect(0, 0, el.width, el.height); c2.setTransform(k, 0, 0, k, (el.width - g.w * k) / 2, (el.height - g.h * k) / 2); g.fitView(g.w / g.h); g.render(c2); }
        if (n++ % 6 === 0 && live) hudRef.current(g);
        if (live && g.over) { endAt.current ||= performance.now(); if (performance.now() - endAt.current > (reduced ? 300 : OWN.includes(id) ? 700 : 1300)) finishRef.current(g); }
      });
      l.sim = false; loop.current = l; if (import.meta.env.DEV) (window as any).__loop = l; layout(); l.start();
      const wait = Math.max(0, (reduced ? 0 : 1100) - (performance.now() - born)); setTimeout(() => { if (dead) return; setReady(true); setIcons((w as any)?.icons); if (ph.current === 'playing') { w?.cut('play'); l!.sim = true; } else if (!filmed.current && w && !reduced) { filmed.current = true; setFilm(true); w.cut('intro'); w.fly('menu', 5.5); setTimeout(() => { if (!dead) setFilm(false); }, 5000); } else w?.fly('menu', 3); }, wait);
    })();
    return () => { dead = true; l?.stop(); if (world.current === w) world.current = null; w?.dispose(); };
  }, [id, flat, settings.effects, reduced, tries]);

  // The scene slides out from behind the menu panel.
  const layout = useCallback(() => { const w = world.current, p = panel.current, r = root.current; if (!w || !r) return; const wide = r.clientWidth > 900; w.side = wide && p ? (p.offsetWidth + 40) / 2 : 0; w.lift = !wide && p ? Math.min(p.offsetHeight, r.clientHeight * 0.8) / 2 : 0; w.margin = { x: 0.02, top: wide ? 0.03 : 0.1, bottom: wide ? 0.03 : matchMedia('(pointer: coarse)').matches ? (meta.pad ? 0.2 : 0.13) : 0.04 }; if (OWN.includes(id)) { const over = ph.current === 'over', brief = ph.current === 'brief', slot = id === 'slice' && brief ? r.querySelector<HTMLElement>('.hero-slot') : null; w.side = id === 'wings' && brief && wide && p ? (p.offsetWidth + 40) / 2 : 0; w.lift = id === 'wings' && brief && !wide && p ? w.lift : 0; w.page = over && p ? { x: p.offsetLeft, y: p.offsetTop, w: p.offsetWidth, h: p.offsetHeight } : slot && p ? { x: p.offsetLeft + slot.offsetLeft, y: p.offsetTop + slot.offsetTop, w: slot.offsetWidth, h: slot.offsetHeight } : null; } w.reframe(); }, [meta, id]);
  useEffect(() => { layout(); const f = () => layout(); addEventListener('resize', f); return () => removeEventListener('resize', f); }, [phase, look, ready, full, film, layout]);

  const start = useCallback(() => {
    if (!Game.current || !loop.current) return; audio.unlock(); setRes(null); setLook(false); S.sawTutorial(id); const g = (game.current = make(false)); if (import.meta.env.DEV) (window as any).__arcadia = g; endAt.current = 0;
    const again = ph.current !== 'brief'; if (world.current) world.current.page = null; if (ph.current === 'brief') send('start'); else send('restart'); const w = world.current; if (w) { w.fly('play', again ? 1 : 1.7); hold.current = reduced ? 0 : again ? 0.62 : 1.3; } loop.current.sim = true; audio.music(id); cv.current?.focus({ preventScroll: true });
  }, [make, id, reduced]);
  /** From the result page back to the first screen, with a fresh bird. */
  const toMenu = () => { send('brief'); setRes(null); if (Game.current) game.current = makeRef.current(true); world.current?.fly('menu', 1.4); };
  const pause = useCallback((hidden = false) => { if (ph.current !== 'playing' || game.current?.over) return; loop.current!.sim = false; game.current?.releaseAll(); send(hidden ? 'hidden' : 'pause'); audio.suspend(); }, []);
  const resume = useCallback(() => { audio.resume(); send('resume'); if (loop.current) loop.current.sim = true; cv.current?.focus({ preventScroll: true }); }, []);
  const toggleFull = useCallback(() => { const el = root.current; if (!el) return; if (document.fullscreenElement) { void document.exitFullscreen(); return; } setFull((v) => { if (!v) el.requestFullscreen?.().catch(() => {}); return !v; }); }, []);

  useEffect(() => {
    const onFs = () => { if (!document.fullscreenElement) setFull(false); }, hide = () => { if (document.hidden) pause(true); }, blur = () => pause(true);
    const act = (code: string) => (Object.keys(keys.current) as Action[]).find((a) => keys.current[a].includes(code)), lit = (code: string, on: boolean) => caps.current?.querySelectorAll<HTMLElement>(`[data-k="${code}"]`).forEach((e) => e.classList.toggle('hit', on));
    const down = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement; if (t.closest?.('input,select,textarea,dialog') || e.metaKey || e.ctrlKey || e.altKey) return; lit(e.code, true);
      if (e.code === 'Escape' || e.code === 'KeyP') { if (ph.current === 'playing') { e.preventDefault(); pause(); } else if (ph.current === 'paused' && !e.repeat) { e.preventDefault(); resume(); } return; }
      if (e.code === 'KeyF' && !e.repeat) { toggleFull(); return; } if (e.code === 'KeyM' && !e.repeat) { S.setSettings({ muted: !useStore.getState().settings.muted }); return; }
      if (ph.current !== 'playing') return; if (t.closest?.('button,a') && (e.code === 'Space' || e.code === 'Enter')) return; const a = act(e.code); if (a) { e.preventDefault(); if (!e.repeat) game.current?.action(a, true); }
    };
    const up = (e: KeyboardEvent) => { lit(e.code, false); const a = act(e.code); if (a && ph.current === 'playing') game.current?.action(a, false); };
    document.addEventListener('visibilitychange', hide); window.addEventListener('blur', blur); window.addEventListener('keydown', down); window.addEventListener('keyup', up); document.addEventListener('fullscreenchange', onFs);
    return () => { document.removeEventListener('visibilitychange', hide); window.removeEventListener('blur', blur); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); document.removeEventListener('fullscreenchange', onFs); };
  }, [pause, resume, toggleFull]);
  useEffect(() => () => { game.current = null; audio.resume(); audio.music(null); }, []);

  const at = (e: { clientX: number; clientY: number }): [number, number] => { const r = cv.current!.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; const g = game.current; if (world.current) return world.current.unproject(x, y); const gw = g?.w ?? 540, gh = g?.h ?? 720, k = Math.min(r.width / gw, r.height / gh); return [(x - (r.width - gw * k) / 2) / k, (y - (r.height - gh * k) / 2) / k]; };
  const ptr = (k: 'down' | 'move' | 'up') => (e: React.PointerEvent) => {
    if (k === 'down') cv.current!.setPointerCapture(e.pointerId);
    if (ph.current === 'playing') { if (hold.current <= 0) { const more = k === 'move' && id === 'slice' ? e.nativeEvent.getCoalescedEvents?.() : undefined; if (more && more.length > 1) for (const q of more) game.current?.pointer(k, ...at(q)); else game.current?.pointer(k, ...at(e)); } return; }
    if (k === 'down') orbit.current = [e.clientX, e.clientY]; else if (k === 'up') orbit.current = null; else if (orbit.current) { world.current?.orbit(e.clientX - orbit.current[0], e.clientY - orbit.current[1]); orbit.current = [e.clientX, e.clientY]; }
  };
  const TKey = ({ a, label, glyph, style }: { a: Action; label: string; glyph?: string; style?: React.CSSProperties }) => <button className="tkey" style={{ padding: '0 18px', ...style }} aria-label={label} onContextMenu={(e) => e.preventDefault()} onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); e.currentTarget.classList.add('held'); if (ph.current === 'playing') game.current?.action(a, true); }} onPointerUp={(e) => { e.currentTarget.classList.remove('held'); game.current?.action(a, false); }} onPointerCancel={(e) => { e.currentTarget.classList.remove('held'); game.current?.action(a, false); }}>{glyph ?? label}</button>;
  const quit = () => { if (leg) leg.onQuit(); else go('/arcade'); };
  const next = GAMES[(GAMES.findIndex((g) => g.id === id) + 1) % GAMES.length], win = res && ((res.o?.newBest && res.o.prevBest > 0) || res.o?.stamp || (res.r.won && !leg)), noLives = (id === 'carrom' && !ENDLESS) || id === 'blockverse' || (id === 'slice' && mode !== 'classic' && !ENDLESS), playing = phase === 'playing', won = !!res && ((res.r.stats.wins ?? 0) > 0 || (res.r.won && id !== 'carrom'));

  return <div ref={root} className={`cab ${full ? 'full' : ''} ${flat ? 'flat' : ''}`} data-world={id} data-phase={phase} style={{ '--g': meta.color, '--g-deep': meta.deep, '--face': `"${meta.face}"`, '--hud': `"${hudFace}"` } as any}>
    <canvas key={`${flat}-${settings.effects}-${tries}-${reduced}`} ref={cv} className="game" tabIndex={0} role="application" aria-label={`${meta.name}. ${meta.keys.map(([a, t]) => `${settings.keys[a].map(keyName).join(' or ')}: ${t}`).join('. ')}`} onPointerDown={ptr('down')} onPointerMove={ptr('move')} onPointerUp={ptr('up')} onPointerCancel={ptr('up')} />
    {!flat && <canvas ref={ink} className="ink" aria-hidden="true" />}
    <div className="vig" aria-hidden="true" />

    <div className="cab-top"><button className="round" aria-label={leg ? 'Leave the tour' : 'Back to the arcade'} onClick={quit}><Glyph n="back" /></button><div className="ml-auto flex gap-2">{playing && <button className="round" aria-label="Pause" onClick={() => pause()}><Glyph n="pause" /></button>}{phase === 'paused' && <button className="round" aria-label="Resume" onClick={resume}><Glyph n="play" /></button>}<button className="round" aria-label={settings.muted ? 'Turn sound on' : 'Mute'} aria-pressed={settings.muted} onClick={() => S.setSettings({ muted: !settings.muted })}><Glyph n={settings.muted ? 'mute' : 'sound'} /></button><button className="round" aria-label="Full screen" onClick={toggleFull}><Glyph n="full" /></button><button className="round" aria-label="Settings" onClick={() => { pause(); S.set({ dialog: 'settings' }); }}><Glyph n="gear" /></button></div></div>

    <dl className="hud hud-l" hidden={!playing && phase !== 'paused'}><div className="hud-main"><dt>Score</dt><dd className="big" ref={h('score')}>0</dd></div>{!leg && <div className="opt"><dt>Best</dt><dd>{fmt(best)}</dd></div>}{beat && <div><dt>{beat.by}</dt><dd ref={h('beat')}>{fmt(beat.score)}</dd></div>}<div><dt>Time</dt><dd ref={h('time')}>0:00</dd></div></dl>
    <dl className="hud hud-r" hidden={!playing && phase !== 'paused'}>{!ENDLESS && <div className="opt"><dt>Level</dt><dd ref={h('level')}>1</dd></div>}{!noLives && <div><dt>Lives</dt><dd ref={h('lives')}>♥♥♥</dd></div>}<div className="opt"><dt>Chain</dt><dd ref={h('combo')}>0</dd></div>{meta.meter && <div className="meter"><dt>{meta.meter}</dt><dd><i ref={h('meter')} /></dd></div>}<div className="opt note"><dt className="sr">Status</dt><dd ref={h('note')} /></div></dl>

    {id === 'wings' && <div className="pw" ref={h('pw')} hidden={!playing}><div className="pw-score"><b ref={h('pwScore')}>0</b>{!leg && best > 0 && <span>Best {fmt(best)}</span>}<span ref={h('pwTime')} />{beat && <span>{beat.by} {fmt(beat.score)}</span>}</div>
      <ul className="pw-got"><li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1l3.1 7.3 7.9.6-6 5.1 1.9 7.7L12 17.6l-6.9 4.1L7 14 1 8.9l7.9-.6z" /></svg><span ref={h('pwStar')}>0</span></li><li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l10 10-10 10L2 12z" /></svg><span ref={h('pwFrag')}>0</span></li><li className="pw-lives" aria-label="Lives"><span ref={h('pwLives')}>◆◆◆</span></li></ul>
      <div className="pw-fold"><Ribbon /><div className="forms">{(['dart', 'crane', 'butterfly'] as const).map((f) => <button key={f} data-f={f} aria-label={f === 'crane' ? 'Back to a crane' : `Fold into a ${f}`} onContextMenu={(e) => e.preventDefault()} onPointerDown={(e) => { e.preventDefault(); const g = game.current as any; if (ph.current === 'playing' && !(f === 'crane' && g?.form === 'crane')) g?.fold(f); }}><FormIcon n={f} />{f !== 'crane' && <kbd>{keyName(settings.keys[f === 'dart' ? 'special' : 'alt'][0])}</kbd>}</button>)}</div></div>
      <p className="pw-hint fly">Tap or press {keyName(settings.keys.fire[0]).toLowerCase()} to flap</p><p className="pw-hint dart">Fold into a dart for the narrow slot</p><p className="pw-hint glide">Open into a butterfly and drift down</p></div>}
    {id === 'slice' && <div className="as" ref={h('as')} hidden={!playing}><div className="as-score"><b ref={h('asScore')}>0</b><em ref={h('asX')} />{!leg && best > 0 && <span>Best {fmt(best)}</span>}{beat && <span>{beat.by} {fmt(beat.score)}</span>}</div>
      <div className="as-mid"><Moons set={(i) => h(`m${i}`) as any} /><span className="as-time" ref={h('asTime')} /></div><span className="as-lives" ref={h('asLives')} aria-label="Lives" /><Pairs icons={icons} set={(i) => h(`p${i}`)} /></div>}
    {film && phase === 'brief' && <div className="film"><p><b>{meta.place}</b><span>{meta.film}</span></p><button className="ghosty" onClick={() => { setFilm(false); world.current?.fly('menu', 1.2); }}>Skip</button></div>}
    {id === 'wings' && phase === 'brief' && !film && <div ref={panel} className="title"><FoldTitle /><p>{leg ? `Stop ${leg.index + 1} of ${leg.total}. ${leg.seconds} seconds.` : beat ? `Beat ${beat.by}: ${fmt(beat.score)}` : 'The art of flight'}</p><button className="play" ref={focusQuietly} disabled={!ready} onClick={start}>Begin flight</button>
      <ul className="how">{([['crane', 'fire', 'flap'], ['dart', 'special', 'dart'], ['butterfly', 'alt', 'butterfly']] as const).map(([f, a, t]) => <li key={f}><FormIcon n={f} /><kbd>{keyName(settings.keys[a][0])}</kbd>{t}</li>)}</ul>
      {!leg && <>{!ENDLESS && <div className="lines"><div role="radiogroup" aria-label="Mode">{meta.modes.map((m) => <button key={m.id} role="radio" aria-checked={mode === m.id} title={m.blurb} onClick={() => setMode(m.id)}>{m.name}</button>)}</div><div role="radiogroup" aria-label="Difficulty">{DIFFICULTY.map((d, i) => <button key={d} role="radio" aria-checked={difficulty === i} onClick={() => S.set({ difficulty: i as 0 | 1 | 2 })}>{d}</button>)}</div></div>}{SLOTS[id]?.map((q) => <PickRow key={q.id} game={id} slot={q} />)}</>}</div>}
    {id === 'slice' && phase === 'brief' && !film && <div ref={panel} className="astral"><h1>Astral Alchemy</h1><p>{leg ? `Stop ${leg.index + 1} of ${leg.total}. ${leg.seconds} seconds.` : beat ? `Beat ${beat.by}: ${fmt(beat.score)}` : 'Slice the universe'}</p><div className="hero-slot" /><button className="play" ref={focusQuietly} disabled={!ready} onClick={start}>Begin</button>
      {!leg && <>{!ENDLESS && <div className="lines"><div role="radiogroup" aria-label="Mode">{meta.modes.map((m) => <button key={m.id} role="radio" aria-checked={mode === m.id} title={m.blurb} onClick={() => setMode(m.id)}>{m.name}</button>)}</div><div role="radiogroup" aria-label="Difficulty">{DIFFICULTY.map((d, i) => <button key={d} role="radio" aria-checked={difficulty === i} onClick={() => S.set({ difficulty: i as 0 | 1 | 2 })}>{d}</button>)}</div></div>}{SLOTS[id]?.map((q) => <PickRow key={q.id} game={id} slot={q} />)}</>}</div>}
    {id === 'slice' && phase === 'brief' && !film && <aside className="mixes"><h2>Cut together</h2><Pairs icons={icons} names /></aside>}
    {!OWN.includes(id) && phase === 'brief' && !look && !film && <div ref={panel} className="menu"><Icon id={id} size={40} /><h1>{meta.name}</h1><p className="where">{leg ? `${meta.place}, stop ${leg.index + 1} of ${leg.total}. ${leg.seconds} seconds.` : `${meta.country}, ${meta.year.toLowerCase()}`}</p>{beat && <p className="where">Beat {beat.by}: {fmt(beat.score)}</p>}
      {!leg && meta.modes.length > 1 && <div className="seg" role="radiogroup" aria-label="Mode">{meta.modes.map((m) => <button key={m.id} role="radio" aria-checked={mode === m.id} onClick={() => setMode(m.id)}>{m.name}</button>)}</div>}
      {!leg && !ENDLESS && mode !== 'two' && <div className="seg" role="radiogroup" aria-label="Difficulty">{DIFFICULTY.map((d, i) => <button key={d} role="radio" aria-checked={difficulty === i} onClick={() => S.set({ difficulty: i as 0 | 1 | 2 })}>{d}</button>)}</div>}
      {!leg && SLOTS[id]?.map((q) => <PickRow key={q.id} game={id} slot={q} />)}
      <Tips steps={meta.steps} /><button className="play" ref={focusQuietly} disabled={!ready} onClick={start}>Start</button>
      {!flat && <button className="ghosty" onClick={() => setLook(true)}>Look around</button>}
      <ul ref={caps} className="keys">{meta.keys.map(([a, t]) => <li key={a}><kbd data-k={settings.keys[a][0]}>{keyName(settings.keys[a][0])}</kbd>{t}</li>)}</ul></div>}
    {phase === 'brief' && look && <button className="play look" ref={focusQuietly} onClick={() => setLook(false)}>Done</button>}
    {phase === 'paused' && <div className="menu mid" role="dialog" aria-label="Paused"><h2>Paused</h2><button className="play" ref={focusQuietly} onClick={resume}>Resume</button>{!leg && <button className="ghosty" onClick={() => { audio.resume(); start(); }}>Restart</button>}<button className="ghosty" onClick={() => S.set({ dialog: 'settings' })}>Settings</button><button className="ghosty" onClick={quit}>Quit</button></div>}
    {id === 'wings' && phase === 'over' && res && <div ref={panel} className="verso" data-paper={loadout(id, S.picks, S.player).paper} aria-live="polite"><h2>{res.o?.newBest ? (res.o.prevBest ? 'A new best' : 'Your first flight') : END.wings[won ? 0 : 1]}</h2><div className="total"><Counter to={res.r.score} /></div>
      <dl><div><dt>Best</dt><dd>{fmt(Math.max(best, leg ? 0 : res.r.score))}</dd></div><div><dt>Distance</dt><dd>{fmt(res.r.stats.x_distance ?? 0)} m</dd></div><div><dt>Fragments</dt><dd>{fmt(res.r.stats.frags ?? 0)}</dd></div><div><dt>Stars</dt><dd>{fmt(res.r.stats.stars ?? 0)}</dd></div></dl>
      {!!(res.o?.achievements.length || res.fresh?.length) && <p className="won">{[...(res.o?.achievements ?? []).map((a) => a.name), ...(res.fresh ?? []).map((n) => `${n} paper`)].slice(0, 4).join(', ')}</p>}
      {res.o?.stamp && <div className="stamped"><Stamp id={id} at={res.r.at} size={92} animate /></div>}
      {leg ? <button className="play" ref={focusQuietly} onClick={() => leg.onDone(res.r, res.o)}>{leg.index + 1 < leg.total ? 'Travel on' : 'Result'}</button> : <><button className="play" ref={focusQuietly} onClick={start}>Fly again</button><div className="lines"><div><button onClick={toMenu}>Papers</button><button onClick={() => setShare(true)}>Challenge</button><button onClick={() => go('/passport/' + id)}>Story</button></div></div></>}</div>}
    {id === 'slice' && phase === 'over' && res && <div ref={panel} className="gemsheet" aria-live="polite"><h2>{res.o?.newBest ? (res.o.prevBest ? 'A new best' : 'First light') : END.slice[res.r.won ? 0 : 1]}</h2><div className="total"><Counter to={res.r.score} /></div>
      <dl><div><dt>Best</dt><dd>{fmt(Math.max(best, leg ? 0 : res.r.score))}</dd></div><div><dt>Fruit</dt><dd>{fmt(res.r.stats.fruit ?? 0)}</dd></div><div><dt>Reactions</dt><dd>{fmt(res.r.stats.reactions ?? 0)}</dd></div><div><dt>Awakenings</dt><dd>{fmt(res.r.stats.awakenings ?? 0)}</dd></div></dl>
      {!!(res.o?.achievements.length || res.fresh?.length) && <p className="won">{[...(res.o?.achievements ?? []).map((a) => a.name), ...(res.fresh ?? []).map((n) => `${n} blade`)].slice(0, 4).join(', ')}</p>}
      {res.o?.stamp && <div className="stamped"><Stamp id={id} at={res.r.at} size={84} animate /></div>}
      {leg ? <button className="play" ref={focusQuietly} onClick={() => leg.onDone(res.r, res.o)}>{leg.index + 1 < leg.total ? 'Travel on' : 'Result'}</button> : <><button className="play" ref={focusQuietly} onClick={start}>Play again</button><div className="lines"><div><button onClick={toMenu}>Blades</button><button onClick={() => setShare(true)}>Challenge</button><button onClick={() => go('/passport/' + id)}>Story</button></div></div></>}</div>}
    {!OWN.includes(id) && phase === 'over' && res && <div ref={panel} className="menu" aria-live="polite">{win && flat && <Confetti />}<h2>{res.r.friendly ? 'Good game' : ENDLESS && id === 'carrom' ? 'The lamp goes out' : ENDLESS && id === 'prism' ? 'The wall wins' : id === 'carrom' && !won && res.r.won ? 'Time' : END[id][won ? 0 : 1]}</h2>{res.o?.newBest && <p className="where">{res.o.prevBest ? 'New record' : 'First score'}</p>}<div className="total"><Counter to={res.r.score} /></div>
      <p className="where">{res.o && !res.r.friendly && <><b>{res.o.norm}</b> of 1,000. +{res.o.xp} XP</>}{res.r.friendly && 'Not ranked'}</p>
      {res.o?.stamp && <div className="stamped"><Stamp id={id} at={res.r.at} size={104} animate /><span>Passport stamped</span></div>}
      {leg ? <button className="play" ref={focusQuietly} onClick={() => leg.onDone(res.r, res.o)}>{leg.index + 1 < leg.total ? 'Travel on' : 'Result'}</button> : <><button className="play" ref={focusQuietly} onClick={start}>Play again</button><div className="pairs"><button className="ghosty" onClick={() => setShare(true)}>Challenge</button><button className="ghosty" onClick={() => send('brief')}>Menu</button><button className="ghosty" onClick={() => go('/passport/' + id)}>Story</button><button className="ghosty" onClick={() => go('/play/' + next.id)}>Next</button></div></>}</div>}

    <div className={`touch ${settings.leftHanded ? 'left' : ''}`}>{playing && <>{meta.pad ? <div className="dpad"><span /><TKey a="up" label="Up" glyph="▲" style={{ padding: 0 }} /><span /><TKey a="left" label="Left" glyph="◀" style={{ padding: 0 }} /><TKey a="down" label="Down" glyph="▼" style={{ padding: 0 }} /><TKey a="right" label="Right" glyph="▶" style={{ padding: 0 }} /></div> : <span />}<div className="flex gap-2 flex-wrap justify-end">{!OWN.includes(id) && meta.touch.map((t) => <TKey key={t.a} {...t} />)}</div></>}</div>
    <Portal id={id} open={ready} error={err} onRetry={() => setTries((n) => n + 1)} />
    {share && res && <ShareDialog onClose={() => setShare(false)} data={{ icon: id, title: meta.name, big: fmt(res.r.score), unit: 'points', line: `${ENDLESS ? 'Endless' : DIFFICULTY[res.r.difficulty]}, best chain ${res.r.maxCombo}, ${clock(res.r.seconds)}`, color: meta.color, link: challengeLink(id, res.r.score, S.player.name), text: `I scored ${fmt(res.r.score)} in ${meta.name} on ARCADIA${ENDLESS ? ' Endless' : ''}. Your turn:` }} />}
  </div>;
}
function Tips({ steps }: { steps: { title: string; text: string }[] }) {
  const [i, set] = useState(0), s = steps[i];
  return <button className="tips" onClick={() => set((i + 1) % steps.length)} aria-label={`Tip ${i + 1} of ${steps.length}: ${s.title}. ${s.text} Next tip`}><b>{s.title}</b><span>{s.text}</span><i aria-hidden="true">{steps.map((_, k) => <u key={k} className={k === i ? 'on' : ''} />)}</i></button>;
}

/** One row of unlockable choices. Locked ones say how to earn them. */
function PickRow({ game, slot }: { game: GameId; slot: Slot }) {
  const { picks, player, set } = useStore(), now = chosen(game, slot, picks, player), [why, setWhy] = useState('');
  return <div className="picks"><div className="pick-h"><span>{slot.name}</span><b>{why || now.name}</b></div><div role="radiogroup" aria-label={slot.name}>{slot.options.map((o) => { const ok = o.open(player); return <button key={o.id} role="radio" aria-checked={o.id === now.id} aria-disabled={!ok} aria-label={ok ? o.name : `${o.name}, locked. ${o.how}`} style={{ '--sw': o.color } as any} onClick={() => { if (ok) { setWhy(''); set({ picks: { ...picks, [`${game}.${slot.id}`]: o.id } }); } else setWhy(o.how); }}>{!ok && <i aria-hidden="true" />}</button>; })}</div></div>;
}
