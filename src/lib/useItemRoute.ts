import { useCallback, useEffect, useState } from 'react';

const readHash = () => {
  const m = location.hash.match(/^#item\/(.+)$/);
  return m ? decodeURIComponent(m[1]) : null;
};
const withoutHash = () => location.pathname + location.search;

/** The open item lives in the URL (#item/<id>), so links and Back keep working. */
export function useItemRoute() {
  const [itemId, setItemId] = useState(readHash);

  useEffect(() => {
    const sync = () => setItemId(readHash());
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync); // the service worker navigates by hash
    return () => { window.removeEventListener('popstate', sync); window.removeEventListener('hashchange', sync); };
  }, []);

  const open = useCallback((id: string) => {
    const url = '#item/' + id;
    // Switching between items replaces the entry, so one Back always closes.
    if (readHash()) history.replaceState(history.state, '', url);
    else history.pushState({ openedInApp: true }, '', url);
    setItemId(String(id));
  }, []);

  const close = useCallback(() => {
    if (!readHash()) return;
    if (history.state?.openedInApp) history.back(); // undo the entry we added
    else history.replaceState(null, '', withoutHash()); // arrived by link
    setItemId(null);
  }, []);

  /** Drop the item from the URL right away, e.g. on sign-out. */
  const clear = useCallback(() => {
    history.replaceState(null, '', withoutHash());
    setItemId(null);
  }, []);

  return { itemId, open, close, clear };
}
