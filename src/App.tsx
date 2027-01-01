import { ENDLESS } from './data/edition';
import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { AnimatePresence, LazyMotion, MotionConfig, domMax, m } from 'framer-motion';
import { audio } from './engine/audio';
import { GAME, type GameId } from './data/games';
import { themeUnlocked, useStore } from './state/store';
import { useReduced } from './ui/bits';
import { useRoute, go } from './ui/router';
import { Footer, Loader, Nav, ProfileDialog, Settings, Toasts } from './ui/Chrome';
import { Cabinet } from './ui/Cabinet';
import { Arcade, Home } from './pages/Home';
import { Tour } from './pages/Tour';
import { Booth } from './pages/Booth';
import { Passport } from './pages/Passport';
import { Ranks } from './pages/Ranks';
import { Profile } from './pages/Profile';
import { About } from './pages/About';
const Sanctuary = lazy(() => import('./pages/Sanctuary'));

const CODE = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA'];
const seen = () => { try { return sessionStorage.getItem('arcadia-loaded') === '1'; } catch { return false; } };
const TITLE: Record<string, string> = { arcade: 'Arcade', tour: 'World tour', passport: 'Passport', ranks: 'Rankings', profile: 'Profile', about: 'About', booth: 'Booth', sanctuary: 'Sanctuary' };

export default function App() {
  const { page: asked, arg, params } = useRoute(), page = ENDLESS && (asked === 'tour' || asked === 'booth') ? 'arcade' : asked, S = useStore(), reduced = useReduced(), s = S.settings, [loading, setLoading] = useState(() => !seen() && page !== 'booth'), main = useRef<HTMLElement>(null), first = useRef(true);
  const theme = themeUnlocked(S.theme, S.player, S.secret) ? S.theme : 'midnight';
  document.documentElement.dataset.theme = theme; document.documentElement.dataset.motion = reduced ? 'reduced' : 'full';
  useEffect(() => { audio.setVolumes({ master: s.muted ? 0 : s.master, sfx: s.sfx, music: s.music, ambience: s.ambienceVol }); audio.ambience(s.ambience); }, [s]);
  useEffect(() => {
    let i = 0; const wake = () => audio.unlock();
    const k = (e: KeyboardEvent) => { i = e.code === CODE[i] ? i + 1 : e.code === CODE[0] ? 1 : 0; if (i === CODE.length) { i = 0; const st = useStore.getState(); st.set({ secret: true, theme: 'phosphor' }); st.toast({ kind: 'info', title: 'Phosphor 1978', text: 'Secret theme unlocked. Change it back on your profile', icon: 'star' }); audio.sfx('big'); } };
    const vis = () => (document.hidden ? audio.suspend() : audio.resume());
    addEventListener('pointerdown', wake); addEventListener('keydown', wake); addEventListener('keydown', k); document.addEventListener('visibilitychange', vis);
    return () => { removeEventListener('pointerdown', wake); removeEventListener('keydown', wake); removeEventListener('keydown', k); document.removeEventListener('visibilitychange', vis); };
  }, []);
  const game = page === 'play' && arg in GAME ? (arg as GameId) : null;
  useEffect(() => { document.title = `${game ? GAME[game].name + ' | ' : TITLE[page] ? TITLE[page] + ' | ' : ''}ARCADIA${ENDLESS ? ' Endless' : ''}`; if (first.current) first.current = false; else main.current?.focus({ preventScroll: true }); }, [page, game]);
  const beat = +(params.get('beat') ?? 0) > 0 ? { score: Math.min(1e9, +params.get('beat')!), by: (params.get('by') ?? 'A friend').slice(0, 16), mode: params.get('mode') ?? undefined } : null;
  const view = game ? <Cabinet key={game} id={game} beat={beat} /> : page === 'arcade' ? <Arcade /> : page === 'tour' ? <Tour /> : page === 'passport' ? <Passport focus={arg} /> : page === 'ranks' ? <Ranks /> : page === 'profile' ? <Profile /> : page === 'sanctuary' ? <Suspense fallback={null}><Sanctuary /></Suspense> : page === 'about' ? <About /> : page === 'booth' ? <Booth /> : page === '' ? <Home /> : <div className="wrap py-28"><h1 className="text-5xl">No machine here</h1><p className="mt-4 mb-7">That address does not match anything in the arcade.</p><button className="btn go" onClick={() => go('/arcade')}>Go to the arcade</button></div>;
  const booth = page === 'booth';
  return <MotionConfig reducedMotion={reduced ? 'always' : 'never'}><LazyMotion features={domMax} strict>
    {loading && <Loader onDone={() => { try { sessionStorage.setItem('arcadia-loaded', '1'); } catch { /* fine */ } setLoading(false); }} />}
    <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus(); }}>Skip to content</a>
    {!booth && <Nav page={page} />}
    <main id="main" ref={main} tabIndex={-1} className={booth ? '' : 'page'} style={{ outline: 'none' }}><AnimatePresence mode="wait" initial={false}><m.div key={game ?? page} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>{view}{!game && !booth && page !== 'tour' && page !== 'sanctuary' && <Footer />}</m.div></AnimatePresence></main>
    <Toasts />{S.dialog === 'settings' && <Settings />}{S.dialog === 'profile' && <ProfileDialog />}{!loading && !S.onboarded && page !== '' && !booth && !S.dialog && !beat && <ProfileDialog first />}
  </LazyMotion></MotionConfig>;
}
