import type { ReactNode, RefObject } from 'react';
import { AWAKE, MODES, POWERS, POWER_IDS, type PowerId } from '../games/flight/rules';
import type { Form } from '../games/wings';
import { FormIcon, Ribbon } from './Paper';

/** Every power-up as a small folded object, drawn once and reused wherever it is needed. */
const P: Record<PowerId | 'phoenixbird' | 'box', ReactNode> = {
  shield: <><path d="M24 4 42 11v14L24 44z" fill="#dfa93e" /><path d="M24 4 6 11v14l18 19z" fill="#f6d070" /><path d="M24 14l3 7h7l-6 5 2 8-6-5-6 5 2-8-6-5h7z" fill="#fff6dc" /></>,
  rush: <><path d="M24 24V4l14 8z" fill="#5fb0cf" /><path d="M24 24h20l-8 14z" fill="#8ccbe2" /><path d="M24 24v20l-14-8z" fill="#5fb0cf" /><path d="M24 24H4l8-14z" fill="#8ccbe2" /><path d="M24 24 38 12l-3 11zM24 24l12 14-11-3zM24 24 10 36l3-11zM24 24 12 10l11 3z" fill="#dff2f8" /><circle cx="24" cy="24" r="3" fill="#e8bc55" /></>,
  slow: <><path d="M9 8h30L24 24z" fill="#b9a5df" /><path d="M24 8h15L24 24z" fill="#d3c4f0" /><path d="M9 40h30L24 24z" fill="#9c86cc" /><path d="M24 24v16H9z" fill="#b9a5df" /><path d="M6 4h36v5H6zM6 39h36v5H6z" fill="#e8bc55" /></>,
  tiny: <><path d="M4 18 30 38l2-16z" fill="#6db391" /><path d="M30 38 44 18 32 22z" fill="#8fcfae" /><path d="M14 20 20 4l12 18z" fill="#b5e2cb" /><path d="M20 4l12 18 2-12z" fill="#8fcfae" /></>,
  spirit: <><path d="M24 22 5 6 3 24z" fill="#cdb6ff" /><path d="M24 22 43 6l2 18z" fill="#e6dbff" /><path d="M24 24 7 29l9 14zM24 24l17 5-9 14z" fill="#b39af0" /><path d="M22 14h4v26l-2 4-2-4z" fill="#8a70cc" /></>,
  magnet: <><path d="M6 8h11v17c0 9 14 9 14 0V8h11v17c0 24-36 24-36 0z" fill="#e8657f" /><path d="M31 8h11v17c0 12-9 18-18 18v-10c4 0 7-2 7-8z" fill="#d24c68" /><path d="M6 5h11v9H6zM31 5h11v9H31z" fill="#fff6ee" /></>,
  phoenix: <><path d="M8 44C8 24 20 8 42 4 40 26 28 38 12 38z" fill="#f09a3c" /><path d="M8 44 42 4C26 10 14 22 12 36z" fill="#ffc65c" /><path d="M5 45 30 17l2 2L8 47z" fill="#fff0cf" /></>,
  golden: <><path d="m24 2 6 11 12-3-3 12 8 7-11 5 1 12-12-4-9 6-2-12L3 32l6-9-5-11 12 2z" fill="#dfa93e" /><path d="M24 11l5 8 9 1-6 7 2 9-10-4-9 4 2-9-7-7 9-1z" fill="#ffe7a6" /><circle cx="24" cy="25" r="5" fill="#d98a2c" /></>,
  phoenixbird: <><path d="M24 30 3 10l6 19z" fill="#f09a3c" /><path d="M24 30 45 10l-6 19z" fill="#ffc65c" /><path d="M24 30 9 29l9 8zM24 30l15-1-9 8z" fill="#e0702c" /><path d="M20 20 24 5l4 15-4 11z" fill="#fff0b0" /><path d="M24 31l-7 14 7-5 7 5z" fill="#ffc65c" /></>,
  box: <><path d="M7 19h34v24H7z" fill="#e78f9f" /><path d="M5 12h38v9H5z" fill="#d97a8d" /><path d="M20 12h8v31h-8z" fill="#f2c65a" /><path d="M24 12 11 3l-2 7zM24 12 37 3l2 7z" fill="#f6d070" /></>,
};
export const PowerIcon = ({ id }: { id: keyof typeof P }) => <svg viewBox="0 0 48 48" aria-hidden="true">{P[id]}</svg>;
const all = (ids: readonly (keyof typeof P)[]) => ids.map((i) => <span key={i} data-i={i}><PowerIcon id={i} /></span>);

type H = (k: string) => (el: HTMLElement | null) => void;
/** Presses go to the button only. The sky behind it never feels them, so an ability can never cost a flap. */
const press = (f: () => void) => ({ onContextMenu: (e: any) => e.preventDefault(), onPointerDown: (e: any) => { e.preventDefault(); e.stopPropagation(); f(); } });

export function FlightHud({ h, root, hidden, game, live, keys, best, extra, mode }: { h: H; root: (el: HTMLElement | null) => void; hidden: boolean; game: RefObject<any>; live: () => boolean; keys: Record<string, string>; best: string; extra?: ReactNode; mode: string }) {
  const M = MODES[mode] ?? MODES.adventure, act = (f: (g: any) => void) => press(() => { if (live() && game.current) f(game.current); });
  return <div className="pw" ref={root} hidden={hidden} data-mode={mode}>
    <div className="pw-score"><div><b ref={h('pwScore')}>0</b><em ref={h('pwX')} aria-label="Combo multiplier" /></div><i className="pips" aria-hidden="true">{[0, 1, 2, 3, 4].map((i) => <u key={i} />)}</i>{best && <span>Best {best}</span>}<span ref={h('pwTime')} /><span ref={h('pwTask')} className="task" />{extra}</div>
    <ul className="pw-got"><li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1l3.1 7.3 7.9.6-6 5.1 1.9 7.7L12 17.6l-6.9 4.1L7 14 1 8.9l7.9-.6z" /></svg><span ref={h('pwStar')}>0</span></li>{!M.zen && <li className="pw-lives" aria-label="Lives"><span ref={h('pwLives')} /></li>}
      {M.powers > 0 && <>{[0, 1].map((i) => <li key={i} className="pow" ref={h(`pow${i}`)} hidden><svg viewBox="0 0 44 44" className="dial" aria-hidden="true"><circle cx="22" cy="22" r="19" /><circle cx="22" cy="22" r="19" className="left" pathLength="100" /></svg>{all(POWER_IDS)}<b ref={h(`powN${i}`)} /></li>)}<li className="pow feather" ref={h('pwFeather')} hidden>{all(['phoenix'])}<b>Second chance</b></li></>}</ul>
    {M.forms && <div className="pw-fold"><div className="forms">{(['dart', 'crane', 'butterfly'] as const).map((f) => <button key={f} data-f={f} aria-label={f === 'crane' ? 'Back to a crane' : `Fold into a ${f}`} {...act((g) => { if (!(f === 'crane' && g.form === 'crane')) g.fold(f); })}><FormIcon n={f} /><u /></button>)}</div><p className="now" ref={h('pwForm')} /></div>}
    {M.powers > 0 && <div className="pw-magic"><div className="charge"><Ribbon /></div><button className="store" aria-label="Use the stored power-up" ref={h('pwStore')} {...act((g) => g.spend())}>{all(POWER_IDS)}<kbd>{keys.boost}</kbd></button><button className="ult" aria-label="Phoenix Awakening" ref={h('pwUlt')} {...act((g) => g.awaken())}>{all(['phoenixbird'])}<kbd>{keys.ult}</kbd></button></div>}
    <p className="pw-hint fly"><span className="k">Press {keys.fire.toLowerCase()} or click</span><span className="t">Tap</span> to flap</p><p className="pw-hint dart">Fold into a dart for the narrow slot</p><p className="pw-hint glide">Open into a butterfly and drift down</p><p className="pw-hint boost">You have a power-up in your pocket</p><p className="pw-hint ult">The phoenix is ready to wake</p>
  </div>;
}
const NAMES: Partial<Record<Form, string>> = { phoenix: 'Phoenix', dragon: 'Paper Dragon', owl: 'Moon Owl', hummingbird: 'Hummingbird' };
/** Writes the game's numbers into the page a few times a second. Nothing here makes React render. */
export function paintFlight(g: any, el: Record<string, HTMLElement | null>, root: HTMLElement | null, put: (k: string, v: string) => void, bump: (el: HTMLElement | null) => void, fmt: (n: number) => string, time: string) {
  if (!root) return; const D = root.dataset, set = (k: string, v: string) => { if (D[k] !== v) { D[k] = v; return true; } return false; };
  put('pwScore', fmt(g.score)); put('pwStar', fmt(g.stars)); put('pwLives', '◆'.repeat(Math.max(0, Math.min(5, g.lives)))); put('pwTime', time); put('pwX', g.times > 1 ? `×${g.times}` : ''); put('pwForm', NAMES[g.form as Form] ?? '');
  put('pwTask', g.dim ? `${Math.min(g.dimN, g.goal)} of ${g.goal}` : ''); if (set('x', String(g.times)) && g.times > 1) bump(el.pwX); if (set('s', String(g.stars)) && g.stars) bump(el.pwStar);
  root.style.setProperty('--e', (g.awake > 0 ? g.awake / AWAKE : g.charge).toFixed(3)); root.style.setProperty('--f', g.energy.toFixed(2)); set('pips', String(Math.min(5, g.streak >= 10 ? 5 : g.streak % 5 || (g.streak ? 5 : 0)))); set('form', g.form); set('low', g.energy < 0.3 ? '1' : '0'); set('hint', g.hint); set('dark', ['3', 'forest'].includes(g.scene) ? '1' : '0'); set('full', g.charge >= 1 ? '1' : '0'); set('awake', g.awake > 0 ? '1' : '0');
  const Q = g.powers, F = Q.fusion; for (let i = 0; i < 2; i++) { const e = el[`pow${i}`]; if (!e) continue; const s = Q.slots[i], id = F ? F.of[i] : s.id, left = F ? Q.fusionLeft : s.left, all = F ? F.time : s.time; if (e.hidden !== !id) e.hidden = !id; if (!id) continue; if (e.dataset.id !== id) e.dataset.id = id; const end = left < 2 ? '1' : '0'; if (e.dataset.end !== end) e.dataset.end = end; e.style.setProperty('--k', ((left / all) * 100).toFixed(1)); e.style.setProperty('--c', F ? F.color : POWERS[id as PowerId].color); put(`powN${i}`, F ? (i ? '' : F.name) : POWERS[id as PowerId].name); }
  const fe = el.pwFeather; if (fe && fe.hidden !== !Q.feather) fe.hidden = !Q.feather; const st = el.pwStore as HTMLButtonElement | null; if (st) { const id = Q.pocket ?? ''; if (st.dataset.id !== id) { st.dataset.id = id; if (id) bump(st.firstElementChild as HTMLElement); } const off = !Q.ready || g.awake > 0; if (st.disabled !== off) st.disabled = off; }
  const u = el.pwUlt as HTMLButtonElement | null; if (u) { const off = g.charge < 1 || g.awake > 0; if (u.disabled !== off) u.disabled = off; }
}
