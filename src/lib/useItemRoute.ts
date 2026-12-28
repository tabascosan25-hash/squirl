import { useCallback, useEffect, useState } from 'react';

interface Route { itemId: string | null; shopId: string | null }

const read = (): Route => {
  const m = location.hash.match(/^#(item|shop)\/(.+)$/);
  if (!m) return { itemId: null, shopId: null };
  const id = decodeURIComponent(m[2]);
  return m[1] === 'item' ? { itemId: id, shopId: null } : { itemId: null, shopId: id };
};
const hasHash = () => /^#(item|shop)\//.test(location.hash);
const withoutHash = () => location.pathname + location.search;

/** The open item or shop lives in the URL (#item/<id>, #shop/<seller id>), so links and Back keep working. */
export function useItemRoute() {
  const [route, setRoute] = useState(read);

  useEffect(() => {
    const sync = () => setRoute(read());
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync); // the service worker navigates by hash
    return () => { window.removeEventListener('popstate', sync); window.removeEventListener('hashchange', sync); };
  }, []);

  const go = useCallback((url: string) => {
    // Switching between items or shops replaces the entry, so one Back always closes.
    if (hasHash()) history.replaceState(history.state, '', url);
    else history.pushState({ openedInApp: true }, '', url);
    setRoute(read());
  }, []);

  const open = useCallback((id: string) => go('#item/' + id), [go]);
  const openShop = useCallback((sellerId: string) => go('#shop/' + encodeURIComponent(sellerId)), [go]);

  const close = useCallback(() => {
    if (!hasHash()) return;
    if (history.state?.openedInApp) history.back(); // undo the entry we added
    else history.replaceState(null, '', withoutHash()); // arrived by link
    setRoute({ itemId: null, shopId: null });
  }, []);

  /** Drop the item from the URL right away, e.g. on sign-out. */
  const clear = useCallback(() => {
    history.replaceState(null, '', withoutHash());
    setRoute({ itemId: null, shopId: null });
  }, []);

  return { itemId: route.itemId, shopId: route.shopId, open, openShop, close, clear };
}
