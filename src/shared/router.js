import { useSyncExternalStore } from 'react';

/** Hash routing keeps both apps deployable as static files. "#/ops/queue/abc" → ['ops', 'queue', 'abc'].
    useSyncExternalStore keeps every screen in step with the address bar, so a tap always changes the page. */
let cache = { hash: null, route: [] };
function snapshot() {
  const hash = window.location.hash;
  if (hash !== cache.hash) cache = { hash, route: hash.replace(/^#\/?/, '').split('?')[0].split('/').filter(Boolean).map(decodeURIComponent) };
  return cache.route;
}
function subscribe(callback) {
  window.addEventListener('hashchange', callback);
  window.addEventListener('popstate', callback);
  return () => { window.removeEventListener('hashchange', callback); window.removeEventListener('popstate', callback); };
}

export function useRoute() { return useSyncExternalStore(subscribe, snapshot); }

export function navigate(path) {
  const target = `#/${path.replace(/^\/+/, '')}`;
  if (window.location.hash !== target) window.location.hash = target;
}

/** The two apps live at separate addresses: community at "/", the authority dashboard at "/ops/". */
export const IS_OPS = typeof document !== 'undefined' && document.getElementById('root')?.dataset.app === 'ops';
export const openCommunity = () => { window.location.href = '/'; };
export const openOps = () => { window.location.href = '/ops/'; };
