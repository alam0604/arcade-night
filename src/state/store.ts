import { ENDLESS } from '../data/edition';
import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type { Action } from '../engine/base';
import type { Ambience } from '../engine/audio';
import { GAMES, type GameId } from '../data/games';
import { ACHIEVEMENTS, addEntry, applyResult, grantAchievements, levelOf, newPlayer, type BoardEntry, type Outcome, type Player, type Result, type TourRecord, legPar } from './progression';

export type KeyMap = Record<Action, string[]>;
export const DEFAULT_KEYS: KeyMap = { left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'], fire: ['Space', 'Enter'], alt: ['KeyC', 'ShiftLeft'], special: ['KeyX', 'KeyZ'] };
export interface Settings { master: number; sfx: number; music: number; ambienceVol: number; ambience: Ambience; muted: boolean; motion: 'auto' | 'reduced' | 'full'; effects: 'auto' | 'low' | 'medium' | 'high'; leftHanded: boolean; keys: KeyMap }
export const THEMES = [
  { id: 'midnight', name: 'Midnight', how: 'Yours from the start', c: ['#0b0824', '#8b5cff', '#3df0ff', '#ff3d9a'] },
  { id: 'sakura', name: 'Night Sakura', how: ENDLESS ? 'Earn 339 XP' : 'Reach level 3', c: ['#230a24', '#ff6fae', '#ffd1e3', '#b98cff'] },
  { id: 'aurora', name: 'Aurora', how: ENDLESS ? 'Earn 1,342 XP' : 'Reach level 6', c: ['#04181f', '#2be8a0', '#7de3ff', '#c58bff'] },
  { id: 'marigold', name: 'Marigold', how: 'Reach an Astral Awakening', c: ['#2a0f16', '#ffb03d', '#ffe3a1', '#ff5a5f'] },
  { id: 'phosphor', name: 'Phosphor 1978', how: 'A secret. An old code still works here', c: ['#031006', '#39ff6a', '#b6ffc6', '#39ff6a'] },
] as const;
export const themeUnlocked = (id: string, p: Player, secret: boolean) => { const l = levelOf(p.xp).level; return id === 'midnight' || (id === 'sakura' && l >= 3) || (id === 'aurora' && l >= 6) || (id === 'marigold' && !!p.achievements.awakened) || (id === 'phosphor' && secret); };

export interface Toast { id: number; kind: 'badge' | 'level' | 'challenge' | 'postcard' | 'info'; title: string; text: string; icon?: GameId | 'star' }
interface State {
  player: Player; board: BoardEntry[]; settings: Settings; theme: string; secret: boolean; onboarded: boolean; tutorials: Partial<Record<GameId, boolean>>; difficulty: 0 | 1 | 2;
  /** Chosen blade, bird, scene and so on, keyed by game and slot. */
  picks: Record<string, string>;
  toasts: Toast[]; dialog: null | 'settings' | 'profile';
  record: (r: Result, legSeconds?: number) => Outcome;
  finishTour: (t: TourRecord) => void;
  boothEntry: (initials: string, total: number) => string;
  set: (s: Partial<Pick<State, 'theme' | 'onboarded' | 'difficulty' | 'dialog' | 'secret' | 'picks'>>) => void;
  setSettings: (s: Partial<Settings>) => void;
  setProfile: (name: string, avatar: number) => void;
  sawTutorial: (g: GameId) => void;
  toast: (t: Omit<Toast, 'id'>) => void; dropToast: (id: number) => void;
  clearBooth: () => void; reset: () => void;
}
const uid = () => Math.random().toString(36).slice(2, 10);

/** localStorage can be missing, full or blocked. Fall back to memory rather than crash. */
const memory = new Map<string, string>();
export const safeStorage: StateStorage = {
  getItem: (k) => { try { return localStorage.getItem(k) ?? memory.get(k) ?? null; } catch { return memory.get(k) ?? null; } },
  setItem: (k, v) => { memory.set(k, v); try { localStorage.setItem(k, v); } catch { /* memory copy is enough for this visit */ } },
  removeItem: (k) => { memory.delete(k); try { localStorage.removeItem(k); } catch { /* same */ } },
};
const settings0: Settings = { master: 0.8, sfx: 0.9, music: 0.5, ambienceVol: 0.4, ambience: 'off', muted: false, motion: 'auto', effects: 'auto', leftHanded: false, keys: DEFAULT_KEYS };
let toastId = 1;

/** Rebuild any missing fields, so a save from an older version still opens. */
export function mergeSave(saved: any, cur: State): State {
  if (!saved || typeof saved !== 'object') return cur;
  const base = newPlayer(saved.player?.id ?? cur.player.id), p = { ...base, ...(saved.player ?? {}) };
  p.games = Object.fromEntries(GAMES.map((g) => [g.id, { ...base.games[g.id], ...(saved.player?.games?.[g.id] ?? {}) }])) as Player['games'];
  const known = (o: any) => Object.fromEntries(Object.entries(o ?? {}).filter(([k]) => GAMES.some((g) => g.id === k)));
  p.stamps = known(p.stamps); p.postcards = known(p.postcards); p.achievements = Object.fromEntries(Object.entries(p.achievements).filter(([k]) => ACHIEVEMENTS.some((a) => a.id === k)));
  return { ...cur, ...saved, picks: saved.picks ?? {}, player: p, board: (Array.isArray(saved.board) ? saved.board : []).filter((e: BoardEntry) => e.board === 'tour' || e.board === 'booth' || GAMES.some((g) => g.id === e.board)), settings: { ...settings0, ...(saved.settings ?? {}), keys: { ...DEFAULT_KEYS, ...(saved.settings?.keys ?? {}) } } };
}

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      player: newPlayer(uid()), board: [], settings: settings0, theme: 'midnight', secret: false, onboarded: false, tutorials: {}, difficulty: 1, picks: {}, toasts: [], dialog: null,
      record: (r, legSeconds) => {
        const { player, out } = applyResult(get().player, r, new Date(r.at), legSeconds ? legPar(r.game, legSeconds) : undefined);
        const board = r.score <= 0 || r.tour ? get().board : addEntry(get().board, { id: uid(), player: player.id, name: player.name, avatar: player.avatar, board: r.game, score: r.score, norm: out.norm, at: r.at });
        set({ player, board }); announce(out, r.game === 'slice' || r.game === 'wings'); return out;
      },
      finishTour: (t) => {
        const p: Player = { ...get().player, achievements: { ...get().player.achievements }, tours: [...get().player.tours, t].slice(-20) };
        const got = grantAchievements(p, t.at); p.xp += 100 + got.length * 50;
        set({ player: p, board: t.quick ? get().board : addEntry(get().board, { id: uid(), player: p.id, name: p.name, avatar: p.avatar, board: 'tour', score: t.total, norm: t.total, at: t.at }) });
        got.forEach((a) => get().toast({ kind: 'badge', title: a.name, text: a.text, icon: a.icon }));
      },
      boothEntry: (initials, total) => { const id = uid(); set({ board: addEntry(get().board, { id, player: id, name: initials, avatar: (Math.random() * 8) | 0, board: 'booth', score: total, norm: total, at: Date.now() }, 500) }); return id; },
      set: (s) => set(s),
      setSettings: (s) => set({ settings: { ...get().settings, ...s } }),
      setProfile: (name, avatar) => { const n = name.trim().slice(0, 16) || 'Player', p = get().player; set({ player: { ...p, name: n, avatar }, board: get().board.map((e) => (e.player === p.id ? { ...e, name: n, avatar } : e)) }); },
      sawTutorial: (g) => set({ tutorials: { ...get().tutorials, [g]: true } }),
      toast: (t) => set({ toasts: [...get().toasts, { ...t, id: toastId++ }].slice(-4) }),
      dropToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
      clearBooth: () => set({ board: get().board.filter((e) => e.board !== 'booth') }),
      reset: () => set({ player: newPlayer(uid()), board: [], theme: 'midnight', secret: false, onboarded: false, tutorials: {}, picks: {} }),
    }),
    {
      name: ENDLESS ? 'arcadia-endless' : 'arcadia', version: 1, storage: createJSONStorage(() => safeStorage),
      partialize: ({ player, board, settings, theme, secret, onboarded, tutorials, difficulty, picks }) => ({ player, board, settings, theme, secret, onboarded, tutorials, difficulty, picks }),
      merge: (s, c) => mergeSave(s, c as State),
    },
  ),
);
/** Two games name new badges on their own result, so no pop-up repeats them there. */
function announce(o: Outcome, shown = false) {
  const t = useStore.getState().toast;
  if (o.levelUp && !ENDLESS) t({ kind: 'level', title: `Level ${o.levelUp}`, text: 'You levelled up', icon: 'star' });
  if (o.postcard) t({ kind: 'postcard', title: 'New postcard', text: 'It is waiting in your passport' });
  o.challenges.forEach((c) => t({ kind: 'challenge', title: 'Challenge complete', text: `${c.text}. +${c.xp} XP`, icon: c.game }));
  if (!shown) o.achievements.forEach((a) => t({ kind: 'badge', title: a.name, text: a.text, icon: a.icon }));
}
