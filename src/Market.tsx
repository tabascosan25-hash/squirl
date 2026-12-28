import { useCallback, useEffect, useRef, useState } from 'react';
import { api, type Listing, type User } from './api';
import Toast, { useToast } from './components/Toast';
import ChatDock, { type Convo } from './features/chat/ChatDock';
import { useChat } from './features/chat/useChat';
import ItemDetail from './features/item/ItemDetail';
import { applyFilters, DEFAULT_FILTERS, Grid, type Filters } from './features/listings/Browse';
import FilterPanel from './features/listings/FilterPanel';
import { useListings } from './features/listings/useListings';
import NotificationBell from './features/notifications/NotificationBell';
import { disablePush } from './features/notifications/push';
import { useNotifications } from './features/notifications/useNotifications';
import Cart from './features/cart/Cart';
import SellSheet from './features/sell/SellSheet';
import NotifySettings from './features/settings/NotifySettings';
import Shop from './features/shop/Shop';
import Header from './Header';
import { useCart } from './lib/cart';
import { useItemRoute } from './lib/useItemRoute';
import { readViewed, rememberViewed } from './lib/viewed';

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
  const cart = useCart();
  const [cartOpen, setCartOpen] = useState(false);
  const chat = useChat();
  const { load: loadChats } = chat;
  const [dockOpen, setDockOpen] = useState(false);
  const [convo, setConvo] = useState<Convo | null>(null);
  const [settings, setSettings] = useState(false);
  const [viewedIds, setViewedIds] = useState(readViewed);

  const openListing = listings.find(l => String(l.id) === route.itemId);
  const overlayOpen = !!selling || settings || cartOpen;
  const openId = openListing ? String(openListing.id) : null;
  const shown = applyFilters(listings, filters, user.id);
  const patch = useCallback((p: Partial<Filters>) => setFilters(f => ({ ...f, ...p })), []);
  const { load: loadNotifications } = notifications;

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => { if (openId) setViewedIds(rememberViewed(openId)); }, [openId]);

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
    toast(isNew ? 'Posted' : 'Saved');
  }

  async function signOut() {
    try { await disablePush(); } catch (e) { console.error(e); }
    route.clear();
    await api.signOut();
  }

  const mode = openListing ? 'show-item' : route.shopId ? 'show-shop' : '';
  const goTab = (t: 'browse' | 'selling') => { patch({ mine: t === 'selling' }); route.close(); };
  const startChat = (listing: Listing, peerId: string, peerName: string) => {
    setConvo({ listingId: String(listing.id), title: listing.title, peerId, peerName });
    setDockOpen(true);
  };
  const tab = filters.mine ? 'selling' : 'browse';
  const post = () => setSelling({ listing: null });

  return (
    <>
      <Header
        user={user}
        tab={tab}
        menuOpen={panel === 'menu'}
        onHome={() => { patch({ cat: 'All', cond: 'Any', q: '', mine: false, minP: 0, maxP: null }); route.close(); window.scrollTo(0, 0); }}
        onTab={goTab}
        onSettings={() => { setPanel(null); setSettings(true); }}
        onToggleMenu={() => setPanel(p => (p === 'menu' ? null : 'menu'))}
        onSignOut={signOut}
        onPost={post}
        cartCount={cart.ids.length}
        onCart={() => { setPanel(null); setCartOpen(true); }}
        bell={
          <NotificationBell
            notifications={notifications}
            open={panel === 'notifications'}
            onToggle={() => setPanel(p => (p === 'notifications' ? null : 'notifications'))}
            onSelect={id => { setPanel(null); route.open(id); void refresh(); }}
          />
        }
      />
      <div className={'shell ' + mode}>
        <aside className="col-filters" aria-label="Search and filters">
          <FilterPanel listings={listings} filters={filters} onFilters={patch} onOpen={route.open} onShop={route.openShop} onPost={post} />
        </aside>
        <main className="col-main">
          {route.shopId ? (
            <Shop sellerId={route.shopId} listings={listings} selectedId={openId} isMe={route.shopId === user.id} onOpen={route.open} onBack={route.close} />
          ) : (
            <>
              <details className="mobile-filters">
                <summary>Search, sort and filters</summary>
                <FilterPanel listings={listings} filters={filters} onFilters={patch} onOpen={route.open} onShop={route.openShop} onPost={post} />
              </details>
              <div className="page-head">
                <h1>{filters.mine ? 'Your listings' : 'Recent listings'}</h1>
              </div>
              <Grid key={JSON.stringify(filters)} items={shown} loaded={loaded} filters={filters} selectedId={openId} onOpen={route.open} onFilters={patch} />
            </>
          )}
        </main>
        <section className="col-detail" aria-label="Item details">
          <div className="col-detail-inner">
            {openListing ? (
              <ItemDetail
                key={openListing.id}
                inCart={cart.ids.includes(String(openListing.id))}
                onCart={id => { cart.add(id); toast('Added to cart'); }}
                onChat={(id, name) => startChat(openListing, id, name)}
                listing={openListing}
                listings={listings}
                viewedIds={viewedIds}
                user={user}
                onBack={route.close}
                onEdit={() => setSelling({ listing: openListing })}
                onDeleted={async () => { route.close(); await refresh(); }}
                onOpen={route.open}
                onShop={route.openShop}
                refresh={refresh}
                toast={toast}
              />
            ) : <p className="help" style={{ fontSize: 15, lineHeight: '24px', color: 'var(--sq-ink-2)' }}>Select an item.</p>}
          </div>
        </section>
      </div>
      {selling && (
        <SellSheet listing={selling.listing} category={filters.cat} user={user} onClose={dismissSell} onSaved={saved} toast={toast} closeRef={closeSell} />
      )}
      {cartOpen && (
        <Cart ids={cart.ids} listings={listings} user={user} onRemove={cart.remove} toast={toast} onClose={() => setCartOpen(false)}
          onSent={sent => { sent.forEach(cart.remove); void loadChats(); if (cart.ids.every(id => sent.includes(id))) { setCartOpen(false); setDockOpen(true); } }} />
      )}
      {settings && <NotifySettings onClose={() => setSettings(false)} toast={toast} />}
      <ChatDock user={user} threads={chat.threads} unread={chat.unread} open={dockOpen} convo={convo}
        onOpen={setDockOpen} onConvo={setConvo} onChanged={loadChats} toast={toast} />
      <Toast message={message} />
    </>
  );
}
