import { useSyncExternalStore } from 'react';
/** Tiny hash router: works from any folder, on any static host, and from a single file. */
let current = typeof location === 'undefined' ? '/' : location.hash.slice(1) || '/';
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
if (typeof window !== 'undefined') window.addEventListener('hashchange', () => { const n = location.hash.slice(1) || '/'; if (n !== current) { current = n; emit(); } });
export function go(path: string) { current = path; try { location.hash = path; } catch { /* sandboxed frames: in-memory routing still works */ } emit(); window.scrollTo(0, 0); }
export function useRoute() {
  const raw = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => current);
  const [path, query] = raw.split('?'), [, page = '', arg = ''] = path.split('/');
  return { page, arg, params: new URLSearchParams(query ?? ''), key: `${page}/${arg}` };
}
export const link = (path: string) => ({ href: `#${path}`, onClick: (e: { preventDefault(): void; metaKey?: boolean; ctrlKey?: boolean }) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go(path); } });
