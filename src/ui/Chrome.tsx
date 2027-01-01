import { ENDLESS } from '../data/edition';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import type { Action } from '../engine/base';
import { audio, type Ambience } from '../engine/audio';
import { AVATARS, Avatar, Dialog, Glyph, Icon, click } from './bits';
import { go, link } from './router';
import { DEFAULT_KEYS, useStore } from '../state/store';
import { GAMES } from '../data/games';

export const Logo = () => <svg width="30" height="30" viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true"><path fill="var(--b)" d="M3 1h2v1h1v2h1v3H5V5H3v2H1V4h1V2h1z" /><path fill="var(--c)" d="M3 3h2v1H3z" /></svg>;
export function Nav({ page }: { page: string }) {
  const S = useStore(), L = [['arcade', 'Arcade'], ...(ENDLESS ? [] : [['tour', 'World tour']]), ['passport', 'Passport'], ['ranks', 'Rankings'], ['about', 'About']];
  return <header className="nav"><div className="wrap nav-in"><a className="logo" aria-label={ENDLESS ? 'ARCADIA Endless home' : 'ARCADIA home'} {...link('/')}><Logo />{ENDLESS ? 'Endless' : 'Arcadia'}</a><nav className="nav-links flex ml-4" aria-label="Main">{L.map(([k, t]) => <a key={k} className="link" aria-current={page === k ? 'page' : undefined} {...link('/' + k)}>{t}</a>)}</nav><div className="ml-auto flex items-center gap-1"><button className="icon-btn" aria-label={S.settings.muted ? 'Turn sound on' : 'Mute'} aria-pressed={S.settings.muted} onClick={() => { audio.unlock(); S.setSettings({ muted: !S.settings.muted }); }}><Glyph n={S.settings.muted ? 'mute' : 'sound'} /></button><button className="icon-btn" aria-label="Settings" onClick={() => S.set({ dialog: 'settings' })}><Glyph n="gear" /></button><a aria-label={`${S.player.name}, your profile`} className="block" {...link('/profile')}><Avatar i={S.player.avatar} size={44} /></a></div></div></header>;
}
export function Footer() {
  const [c, set] = useState(0), toast = useStore((s) => s.toast);
  const coin = () => { audio.unlock(); audio.sfx('coin'); set(c + 1); if (c + 1 === 5) toast({ kind: 'info', title: 'Five credits', text: 'Now try: up up down down left right left right B A' }); };
  return <footer style={{ background: 'var(--deep)' }}><div aria-hidden="true" style={{ height: 34, background: 'repeating-conic-gradient(var(--raise) 0 25%, var(--ink) 0 50%) 0 0/34px 34px' }} /><div className="wrap py-14 grid md:grid-cols-[1.5fr_1fr_auto] gap-10"><div><p className="sign text-3xl">{ENDLESS ? 'Arcadia Endless' : 'Arcadia'}</p></div><ul className="m-0 p-0 list-none grid grid-cols-2 gap-2">{GAMES.map((g) => <li key={g.id}><a style={{ color: 'var(--text)' }} {...link('/play/' + g.id)}>{g.name}</a></li>)}{!ENDLESS && <li><a style={{ color: 'var(--text)' }} {...link('/booth')}>Booth mode</a></li>}</ul><button onClick={coin} className="border-0 p-4 grid justify-items-center gap-2" style={{ background: '#1a1a24', color: '#ffb03d' }}><span style={{ width: 8, height: 44, background: '#000', boxShadow: '0 0 0 5px #56536b, 0 0 0 9px #2c2a38' }} /><span className="px mt-3">Insert coin</span><span className="px text-sm" aria-live="polite">{c} credit{c === 1 ? '' : 's'}</span></button></div></footer>;
}
export function Toasts() {
  const { toasts, dropToast } = useStore();
  return <div className="toasts" role="status" aria-live="polite"><AnimatePresence>{toasts.map((t) => <Toast key={t.id} t={t} drop={dropToast} />)}</AnimatePresence></div>;
}
function Toast({ t, drop }: { t: any; drop: (n: number) => void }) {
  useEffect(() => { if (t.kind !== 'info') audio.sfx('badge'); const x = setTimeout(() => drop(t.id), 5200); return () => clearTimeout(x); }, []);
  return <m.div layout initial={{ opacity: 0, x: 80 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 80 }} className="toast">{t.icon && <Icon id={t.icon} size={38} color="#7a2c0a" light="#fff6dd" />}<div><p className="font-bold leading-tight">{t.title}</p><p className="text-sm leading-snug">{t.text}</p></div></m.div>;
}
const NAMES: Record<Action, string> = { left: 'Left', right: 'Right', up: 'Up or turn', down: 'Down', fire: 'Fire, drop or dash', alt: 'Hold piece', special: 'Nova or turn back', boost: 'Use stored power-up', ult: 'Phoenix Awakening', swap: 'Change form' };
export function Settings() {
  const S = useStore(), s = S.settings, up = S.setSettings, [bind, setBind] = useState<Action | null>(null);
  useEffect(() => { if (!bind) return; const f = (e: KeyboardEvent) => { e.preventDefault(); e.stopPropagation(); if (e.code !== 'Escape' && !['KeyP', 'KeyF', 'KeyM'].includes(e.code)) { const k = Object.fromEntries(Object.entries(s.keys).map(([a, v]) => [a, v.filter((c) => c !== e.code)])) as typeof s.keys; k[bind] = [e.code, ...k[bind]].slice(0, 2); up({ keys: k }); } setBind(null); }; addEventListener('keydown', f, true); return () => removeEventListener('keydown', f, true); }, [bind]);
  const range = (k: 'master' | 'sfx' | 'music' | 'ambienceVol', t: string) => <label className="grid grid-cols-[130px_1fr_44px] items-center gap-3">{t}<input type="range" min="0" max="1" step="0.05" value={s[k]} onChange={(e) => { audio.unlock(); up({ [k]: +e.target.value }); }} onPointerUp={() => audio.sfx('click')} /><span className="px text-lg text-right">{Math.round(s[k] * 100)}</span></label>;
  const pick = <T extends string>(label: string, v: T, o: [T, string][], f: (x: T) => void) => <div className="mt-5"><p className="mb-2 font-semibold" id={'l' + label}>{label}</p><div className="flex flex-wrap gap-2" role="group" aria-labelledby={'l' + label}>{o.map(([k, t]) => <button key={k} className={`btn small ${v === k ? 'on' : ''}`} aria-pressed={v === k} onClick={() => { click(); f(k); }}>{t}</button>)}</div></div>;
  return <Dialog label="Settings" onClose={() => S.set({ dialog: null })}><h2 className="text-3xl mb-6">Settings</h2>{range('master', 'Everything')}{range('sfx', 'Effects')}{range('music', 'Music')}{range('ambienceVol', 'Ambience')}<label className="flex items-center gap-3 mt-3 min-h-[44px]"><input type="checkbox" className="w-6 h-6" checked={s.muted} onChange={(e) => up({ muted: e.target.checked })} />Mute all sound</label>
    {pick<Ambience>('Room ambience', s.ambience, [['off', 'Quiet'], ['rain', 'Neon rain'], ['hum', 'Machine hum'], ['waves', 'Night sea']], (ambience) => { audio.unlock(); up({ ambience }); })}
    {pick('Motion', s.motion, [['auto', 'Follow my system'], ['reduced', 'Reduced'], ['full', 'Full']], (motion) => up({ motion }))}
    {pick('Graphics', s.effects, [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']], (effects) => up({ effects }))}
    <label className="flex items-center gap-3 mt-5 min-h-[44px]"><input type="checkbox" className="w-6 h-6" checked={s.leftHanded} onChange={(e) => up({ leftHanded: e.target.checked })} />Left-handed touch buttons</label>
    <label className="flex items-center gap-3 min-h-[44px]"><input type="checkbox" className="w-6 h-6" checked={s.dpad} onChange={(e) => up({ dpad: e.target.checked })} />Arrow buttons in Serpent</label>
    <label className="flex items-center gap-3 min-h-[44px]"><input type="checkbox" className="w-6 h-6" checked={s.haptics} onChange={(e) => { up({ haptics: e.target.checked }); if (e.target.checked) navigator.vibrate?.(30); }} />Vibration on phones that have it</label>
    <h3 className="text-xl mt-7 mb-3">Keys</h3><div className="grid sm:grid-cols-2 gap-2">{(Object.keys(NAMES) as Action[]).map((a) => <div key={a} className="flex items-center justify-between gap-3"><span className="text-sm">{NAMES[a]}</span><button className={`btn small ${bind === a ? 'on' : ''}`} onClick={() => setBind(a)} aria-label={`Change key for ${NAMES[a]}`}>{bind === a ? 'Press a key' : s.keys[a].map((k) => k.replace(/^Key|^Arrow/, '')).join(' / ') || 'None'}</button></div>)}</div><button className="btn small mt-4" onClick={() => up({ keys: DEFAULT_KEYS })}>Restore default keys</button></Dialog>;
}
export function ProfileDialog({ first }: { first?: boolean }) {
  const S = useStore(), [name, setN] = useState(S.player.name === 'Player' ? '' : S.player.name), [av, setA] = useState(S.player.avatar);
  const close = () => S.set({ dialog: null, onboarded: true }), save = () => { audio.unlock(); audio.sfx('stamp'); S.setProfile(name, av); close(); };
  return <Dialog label={first ? 'Welcome' : 'Edit profile'} onClose={close}><form onSubmit={(e) => { e.preventDefault(); save(); }}><h2 className="text-3xl pr-12">{first ? 'Your passport' : 'Name and face'}</h2>{first && <p className="muted mt-2 text-sm">Saved in this browser</p>}<label className="block mt-6 mb-2 font-semibold" htmlFor="pn">Name</label><input id="pn" className="input" value={name} maxLength={16} autoComplete="nickname" onChange={(e) => setN(e.target.value)} autoFocus /><fieldset className="border-0 p-0 mt-6"><legend className="font-semibold mb-3">Pick a face</legend><div className="grid grid-cols-4 gap-3 w-fit">{Array.from({ length: AVATARS }, (_, i) => <label key={i} className="cursor-pointer"><input type="radio" name="av" className="sr peer" checked={av === i} onChange={() => setA(i)} aria-label={`Face ${i + 1}`} /><span className="block border-4 peer-focus-visible:outline-3 outline-white" style={{ borderColor: av === i ? 'var(--b)' : 'transparent' }}><Avatar i={i} size={62} /></span></label>)}</div></fieldset><div className="flex flex-wrap gap-3 mt-7"><button className="btn go">{'Save'}</button>{first && <button type="button" className="btn" onClick={close}>Skip</button>}</div></form></Dialog>;
}
/** Waits for the fonts, for 1.5 to 3 seconds. Any key or click skips it. */
export function Loader({ onDone }: { onDone: () => void }) {
  const [p, set] = useState(0), done = useRef(false), end = () => { if (!done.current) { done.current = true; onDone(); } };
  useEffect(() => { let fonts = false; void document.fonts?.ready.then(() => { fonts = true; }); const t0 = performance.now(), t = setInterval(() => { const e = performance.now() - t0; set(Math.min(16, Math.floor(e / 88))); if ((e > 1500 && fonts) || e > 3000) end(); }, 60); const k = () => end(); addEventListener('keydown', k); return () => { clearInterval(t); removeEventListener('keydown', k); }; }, []);
  return <button className="loader" onClick={() => { audio.unlock(); audio.sfx('coin'); end(); }} aria-label="Loading ARCADIA. Press to skip"><span className="tube"><span className="sign block text-[clamp(44px,11vw,130px)]" style={{ color: '#fff' }}>Arcadia</span><span className="flex justify-center gap-[6px] mt-8" aria-hidden="true">{Array.from({ length: 16 }, (_, i) => <i key={i} style={{ width: 14, height: 22, background: i < p ? ['#ff3d9a', '#ffc25c', '#8fa2ff', '#2be8a0', '#ff8a3d'][i % 5] : '#221b45' }} />)}</span></span></button>;
}
export { go };
