import { useCallback, useEffect, useRef, useState } from 'react';
import { api, type Listing, type User } from './api';
import Toast, { useToast } from './components/Toast';
import ChatDock, { winKey, type ChatWindow, type Convo } from './features/chat/ChatDock';
import { useChat } from './features/chat/useChat';
import ItemDetail from './features/item/ItemDetail';
import { applyFilters, DEFAULT_FILTERS, Grid, type Filters } from './features/listings/Browse';
import FilterPanel from './features/listings/FilterPanel';
import { useListings } from './features/listings/useListings';
import NotificationBell from './features/notifications/NotificationBell';
import { disablePush } from './features/notifications/push';
import { useNotifications } from './features/notifications/useNotifications';
import Icon from './components/Icon';
import { CATEGORIES } from './features/listings/categories';
import Cart from './features/cart/Cart';
import { SavedProvider } from './lib/SavedContext';
import { useSaved } from './lib/saved';
import { useDrafts, type Draft } from './lib/drafts';
import { ago } from './lib/format';
import SellSheet from './features/sell/SellSheet';
import NotifySettings from './features/settings/NotifySettings';
import Shop from './features/shop/Shop';
import Header from './Header';
import { BottomNav, FiltersSheet, MeScreen, MessagesScreen, type Screen, type TabKey } from './features/mobile/MobileScreens';
import { useCart } from './lib/cart';
import { useItemRoute } from './lib/useItemRoute';

/** Everything a signed-in person sees. */
export default function Market({ user }: { user: User }) {
  const { message, toast } = useToast();
  const { listings, loaded, refresh } = useListings(toast);
  const notifications = useNotifications(toast);
  const route = useItemRoute();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [panel, setPanel] = useState<'menu' | 'notifications' | null>(null);
  const [selling, setSelling] = useState<{ listing: Listing | null; template?: Listing; draft?: Draft } | null>(null);
  const saved = useSaved();
  const drafts = useDrafts();
  const closeSell = useRef<(() => void) | null>(null);
  const cart = useCart();
  const [cartOpen, setCartOpen] = useState(false);
  const chat = useChat();
  const { load: loadChats } = chat;
  const [listOpen, setListOpen] = useState(false);
  const [windows, setWindows] = useState<ChatWindow[]>([]);
  const [settings, setSettings] = useState(false);
  const [hideFilters, setHideFilters] = useState(false);
  const [screen, setScreen] = useState<Screen>(null);
  const [thread, setThread] = useState<Convo | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const openListing = listings.find(l => String(l.id) === route.itemId);
  const overlayOpen = !!selling || settings || cartOpen || filtersOpen;
  const openId = openListing ? String(openListing.id) : null;
  const shown = applyFilters(listings, filters, user.id, saved.ids);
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
    const mq = window.matchMedia('(min-width:1024px)');
    const on = () => { if (mq.matches) { setScreen(null); setFiltersOpen(false); } };
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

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

  async function afterSave(isNew: boolean) {
    setSelling(null);
    if (isNew) {
      route.close();
      patch({ cat: 'All', mine: false, saved: false });
    }
    await refresh();
    toast(isNew ? 'Posted' : 'Saved');
  }

  async function signOut() {
    try { await disablePush(); } catch (e) { console.error(e); }
    route.clear();
    await api.signOut();
  }

  const mode = openListing ? 'show-item has-detail' : route.shopId ? 'show-shop' : '';
  const goTab = (t: 'browse' | 'selling' | 'saved') => { patch({ mine: t === 'selling', saved: t === 'saved' }); setScreen(null); route.close(); };
  const startChat = (listing: Listing, peerId: string, peerName: string) => {
    openConvo({ listingId: String(listing.id), title: listing.title, peerId, peerName });
  };
  const openConvo = (c: Convo) => {
    if (!window.matchMedia('(min-width:1024px)').matches) { setThread(c); setScreen('messages'); route.close(); return; }
    setWindows(ws => [...ws.filter(w => winKey(w) !== winKey(c)), { ...c, min: false }].slice(-3));
  };
  const bottomTab: TabKey = screen ?? (filters.saved ? 'saved' : filters.mine ? 'me' : 'browse');
  const goBottom = (t: TabKey) => {
    setThread(null); route.close();
    if (t === 'messages' || t === 'me') { setScreen(t); patch({ mine: false, saved: false }); void loadChats(); return; }
    setScreen(null); patch({ mine: false, saved: t === 'saved' });
  };
  const tab = filters.mine ? 'selling' : filters.saved ? 'saved' : 'browse';
  const post = () => setSelling({ listing: null });

  return (
    <SavedProvider value={saved}>
      <Header
        user={user}
        tab={tab}
        menuOpen={panel === 'menu'}
        onHome={() => { patch({ cat: 'All', cond: 'Any', q: '', mine: false, saved: false, minP: 0, maxP: null }); route.close(); window.scrollTo(0, 0); }}
        onTab={goTab}
        onSettings={() => { setPanel(null); setSettings(true); }}
        onToggleMenu={() => setPanel(p => (p === 'menu' ? null : 'menu'))}
        onSignOut={signOut}
        onPost={post}
        cartCount={cart.ids.length}
        cat={filters.cat}
        onCat={c => { patch({ cat: c, mine: false, saved: false }); route.close(); }}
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
      <div className={'shell ' + mode + (hideFilters ? ' no-filters' : '') + (screen ? ' has-screen' : '')}>
        <aside className="col-filters" aria-label="Search and filters">
          <button className="iconbtn bare only-desktop filters-toggle" aria-label={hideFilters ? 'Show filters' : 'Hide filters'} aria-expanded={!hideFilters} onClick={() => setHideFilters(h => !h)}><Icon name={hideFilters ? 'menu' : 'close'} size={20} /></button>
          <FilterPanel listings={listings} filters={filters} onFilters={patch} onOpen={route.open} onShop={route.openShop} onPost={post} />
        </aside>
        <main className="col-main">
          {screen === 'messages' ? (
            <MessagesScreen threads={chat.threads} convo={thread} user={user} onOpen={setThread} onBack={() => setThread(null)} onChanged={loadChats} toast={toast} />
          ) : screen === 'me' ? (
            <MeScreen user={user} mineCount={listings.filter(l => l.seller_id === user.id).length} draftCount={drafts.drafts.length} onPost={post}
              onListings={() => { setScreen(null); patch({ mine: true, saved: false }); }} onSettings={() => setSettings(true)} onSignOut={signOut} />
          ) : route.shopId ? (
            <Shop sellerId={route.shopId} listings={listings} selectedId={openId} isMe={route.shopId === user.id} onOpen={route.open} onBack={route.close} />
          ) : (
            <>
              <div className="m-search only-mobile">
                <label className="search"><Icon name="search" /><input type="search" placeholder="Fridge, lamp, textbook" autoComplete="off" aria-label="Search" value={filters.q} onChange={e => patch({ q: e.target.value })} /></label>
                <button className="iconbtn m-filter-btn" aria-label="Filters" onClick={() => setFiltersOpen(true)}><Icon name="menu" /></button>
              </div>
              <nav className="m-cats only-mobile" aria-label="Categories">
                {['All', ...CATEGORIES].map(c => <button key={c} aria-current={filters.cat === c ? 'page' : undefined} onClick={() => patch({ cat: c })}>{c}</button>)}
              </nav>
              <div className="page-head">
                <h1>{filters.mine ? 'Your listings' : filters.saved ? 'Saved' : 'Recent listings'}</h1>
              </div>
              {filters.mine && drafts.drafts.length > 0 && (
                <div className="drafts">
                  <p className="eyebrow">Drafts</p>
                  {drafts.drafts.map(d => (
                    <div className="row" key={d.id}>
                      <span className="grow">{d.form.title || 'Untitled'}<span className="m" style={{ display: 'block' }}>{ago(d.savedAt)}</span></span>
                      <button className="link" onClick={() => setSelling({ listing: null, draft: d })}>Continue</button>
                      <button className="link" onClick={() => drafts.remove(d.id)}>Delete</button>
                    </div>
                  ))}
                </div>
              )}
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
                onCart={id => { cart.add(id); toast('Added to bag'); }}
                onBuy={id => { cart.add(id); setPanel(null); setCartOpen(true); }}
                listings={listings}
                onSimilar={() => setSelling({ listing: null, template: openListing })}
                onChat={(id, name) => startChat(openListing, id, name)}
                listing={openListing}
                user={user}
                onBack={route.close}
                onEdit={() => setSelling({ listing: openListing })}
                onDeleted={async () => { route.close(); await refresh(); }}
                onShop={route.openShop}
                refresh={refresh}
                toast={toast}
              />
            ) : null}
          </div>
        </section>
      </div>
      {!openListing && !selling && <BottomNav active={bottomTab} unread={chat.unread} onTab={goBottom} onSell={post} />}
      {filtersOpen && (
        <FiltersSheet count={shown.length} onClose={() => setFiltersOpen(false)}>
          <FilterPanel listings={listings} filters={filters} onFilters={patch} onOpen={id => { setFiltersOpen(false); route.open(id); }} onShop={id => { setFiltersOpen(false); route.openShop(id); }} onPost={post} />
        </FiltersSheet>
      )}
      {selling && (
        <SellSheet listing={selling.listing} template={selling.template} draft={selling.draft} onDraft={drafts.save} onDraftDone={drafts.remove} category={filters.cat} user={user} onClose={dismissSell} onSaved={afterSave} toast={toast} closeRef={closeSell} />
      )}
      {cartOpen && (
        <Cart ids={cart.ids} listings={listings} user={user} onRemove={cart.remove} toast={toast} onClose={() => setCartOpen(false)}
          onSent={sent => { sent.forEach(cart.remove); void loadChats(); if (cart.ids.every(id => sent.includes(id))) { setCartOpen(false); setListOpen(true); } }} />
      )}
      {settings && <NotifySettings onClose={() => setSettings(false)} toast={toast} />}
      <ChatDock user={user} threads={chat.threads} unread={chat.unread} listOpen={listOpen} windows={windows}
        onList={setListOpen} onOpen={openConvo}
        onMin={k => setWindows(ws => ws.map(w => winKey(w) === k ? { ...w, min: !w.min } : w))}
        onClose={k => setWindows(ws => ws.filter(w => winKey(w) !== k))}
        onChanged={loadChats} toast={toast} />
      <Toast message={message} />
    </SavedProvider>
  );
}
