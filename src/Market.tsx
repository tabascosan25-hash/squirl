import { useCallback, useEffect, useRef, useState } from 'react';
import { api, type Listing, type User } from './api';
import Toast, { useToast } from './components/Toast';
import ItemSheet from './features/item/ItemSheet';
import Browse, { DEFAULT_FILTERS, type Filters } from './features/listings/Browse';
import { useListings } from './features/listings/useListings';
import NotificationBell from './features/notifications/NotificationBell';
import { disablePush } from './features/notifications/push';
import { useNotifications } from './features/notifications/useNotifications';
import SellSheet from './features/sell/SellSheet';
import Header from './Header';
import { useItemRoute } from './lib/useItemRoute';

/** Everything a signed-in person sees. */
export default function Market({ user }: { user: User }) {
  const { message, toast } = useToast();
  const { listings, loaded, refresh } = useListings(toast);
  const notifications = useNotifications(toast);
  const route = useItemRoute();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [panel, setPanel] = useState<'menu' | 'notifications' | null>(null);
  const [selling, setSelling] = useState<{ listing: Listing | null } | null>(null);
  const closeSell = useRef<(() => void) | null>(null);

  const openListing = listings.find(l => String(l.id) === route.itemId);
  const overlayOpen = !!openListing || !!selling;
  const patch = useCallback((p: Partial<Filters>) => setFilters(f => ({ ...f, ...p })), []);
  const { load: loadNotifications } = notifications;

  useEffect(() => { void refresh(); }, [refresh]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      void refresh();
      void loadNotifications();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [refresh, loadNotifications]);

  useEffect(() => {
    document.body.style.overflow = overlayOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [overlayOpen]);

  useEffect(() => {
    const close = () => setPanel(null);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (selling) closeSell.current?.();
      else route.close();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [selling, route.close]);

  function dismissSell() {
    // Leaving an edit closes the item underneath too.
    if (selling?.listing) route.close();
    setSelling(null);
  }

  async function saved(isNew: boolean) {
    setSelling(null);
    if (isNew) {
      route.close();
      patch({ cat: 'All', mine: false });
    }
    await refresh();
    toast(isNew ? 'Posted! 🎉' : 'Saved ✓');
  }

  async function signOut() {
    try { await disablePush(); } catch (e) { console.error(e); }
    route.clear();
    await api.signOut();
  }

  return (
    <>
      <Header
        user={user}
        mine={filters.mine}
        menuOpen={panel === 'menu'}
        onHome={() => { patch({ cat: 'All', q: '', mine: false }); route.close(); window.scrollTo(0, 0); }}
        onToggleMine={() => patch({ mine: !filters.mine })}
        onToggleMenu={() => setPanel(p => (p === 'menu' ? null : 'menu'))}
        onSignOut={signOut}
        bell={
          <NotificationBell
            notifications={notifications}
            open={panel === 'notifications'}
            onToggle={() => setPanel(p => (p === 'notifications' ? null : 'notifications'))}
            onSelect={id => { setPanel(null); route.open(id); void refresh(); }}
          />
        }
      />
      <Browse listings={listings} loaded={loaded} userId={user.id} filters={filters} onFilters={patch} onOpen={route.open} />
      <button className="btn fab" onClick={() => setSelling({ listing: null })}>＋ Sell</button>

      {openListing && (
        <ItemSheet
          key={openListing.id}
          listing={openListing}
          user={user}
          hidden={!!selling}
          onClose={route.close}
          onEdit={() => setSelling({ listing: openListing })}
          onDeleted={async () => { route.close(); await refresh(); }}
          refresh={refresh}
          toast={toast}
        />
      )}
      {selling && (
        <SellSheet listing={selling.listing} category={filters.cat} user={user} onClose={dismissSell} onSaved={saved} toast={toast} closeRef={closeSell} />
      )}
      <Toast message={message} />
    </>
  );
}
