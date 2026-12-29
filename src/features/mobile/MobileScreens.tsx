import type { ReactNode } from 'react';
import type { ChatThread, User } from '../../api';
import Icon from '../../components/Icon';
import { ago, initials } from '../../lib/format';
import { userName } from '../../lib/user';
import ChatPanel from '../chat/ChatPanel';
import type { Convo } from '../chat/ChatDock';

export type Screen = 'messages' | 'me' | null;
export type TabKey = 'browse' | 'saved' | 'messages' | 'me';

/** Fixed bottom tab bar for phone and tablet. */
export function BottomNav({ active, unread, onTab, onSell }: { active: TabKey; unread: number; onTab: (t: TabKey) => void; onSell: () => void }) {
  const tab = (k: TabKey, label: string, icon: 'search' | 'heart' | 'chat' | 'user') => (
    <button key={k} aria-current={active === k ? 'page' : undefined} onClick={() => onTab(k)}>
      <span className="bn-ic"><Icon name={icon} size={22} />{k === 'messages' && unread > 0 && <span className="badgecount">{unread > 9 ? '9+' : unread}</span>}</span>
      {label}
    </button>
  );
  return (
    <nav className="bottom-nav" aria-label="Main">
      {tab('browse', 'Browse', 'search')}
      {tab('saved', 'Saved', 'heart')}
      <button className="bn-sell" aria-label="Sell an item" onClick={onSell}><span className="bn-plus"><Icon name="plus" size={22} /></span>Sell</button>
      {tab('messages', 'Messages', 'chat')}
      {tab('me', 'Me', 'user')}
    </nav>
  );
}

function Screen({ title, onBack, children, foot }: { title: string; onBack?: () => void; children: ReactNode; foot?: ReactNode }) {
  return (
    <div className="m-screen">
      <div className="m-bar">
        {onBack && <button className="iconbtn bare" aria-label="Back" onClick={onBack}><Icon name="back" /></button>}
        <h1>{title}</h1>
      </div>
      <div className="m-body">{children}</div>
      {foot}
    </div>
  );
}

export function MessagesScreen({ threads, convo, user, onOpen, onBack, onChanged, toast }: {
  threads: ChatThread[]; convo: Convo | null; user: User; onOpen: (c: Convo) => void; onBack: () => void; onChanged: () => void; toast: (m: string) => void;
}) {
  if (convo) {
    return (
      <div className="m-thread">
        <div className="m-bar">
          <button className="iconbtn bare" aria-label="Back to messages" onClick={onBack}><Icon name="back" /></button>
          <span className="dock-title"><h2>{convo.peerName}</h2><span>{convo.title}</span></span>
        </div>
        <ChatPanel listingId={convo.listingId} user={user} peer={{ id: convo.peerId, name: convo.peerName }} onChanged={onChanged} toast={toast} />
      </div>
    );
  }
  return (
    <Screen title="Messages">
      {threads.length === 0 ? <p className="dock-empty">No messages yet.</p> : threads.map(t => (
        <button key={t.listing_id + '|' + t.other_id} className="dock-row"
          onClick={() => onOpen({ listingId: String(t.listing_id), title: t.listing_title, peerId: t.other_id, peerName: t.other_name })}>
          <span className="avatar sm" aria-hidden="true">{t.other_name.slice(0, 1).toUpperCase()}</span>
          <span className="grow">
            <b style={{ fontWeight: t.unread ? 600 : 500 }}>{t.other_name}</b>
            <span className="m">{t.listing_title}</span>
            <span className="m clamp">{t.last_body}</span>
          </span>
          <span className="m">{ago(t.last_at)}</span>
          {t.unread > 0 && <span className="tag solid">{t.unread}</span>}
        </button>
      ))}
    </Screen>
  );
}

export function MeScreen({ user, mineCount, draftCount, onPost, onListings, onSettings, onSignOut }: {
  user: User; mineCount: number; draftCount: number; onPost: () => void; onListings: () => void; onSettings: () => void; onSignOut: () => void;
}) {
  const picture = user.user_metadata?.avatar_url;
  return (
    <Screen title="Me">
      <div className="me-id">
        <span className="avatar">{picture ? <img src={picture} alt="" referrerPolicy="no-referrer" /> : initials(userName(user))}</span>
        <span><b>{userName(user)}</b><span className="m">{user.email}</span></span>
      </div>
      <button className="btn full" onClick={onPost}><Icon name="plus" /> Post an item</button>
      <p className="eyebrow">Selling</p>
      <button className="dock-row" onClick={onListings}><span className="grow">Your listings{draftCount > 0 && <span className="m">{draftCount} {draftCount === 1 ? 'draft' : 'drafts'} saved on this device</span>}</span><span className="m">{mineCount}</span><Icon name="down" /></button>
      <p className="eyebrow">Account</p>
      <button className="dock-row" onClick={onSettings}><span className="grow">Settings</span></button>
      <button className="dock-row" onClick={onSignOut}><span className="grow">Sign out</span></button>
    </Screen>
  );
}

export function FiltersSheet({ count, onClose, children }: { count: number; onClose: () => void; children: ReactNode }) {
  return (
    <div className="m-filters" role="dialog" aria-label="Filters">
      <div className="m-bar"><h1>Filters</h1><button className="iconbtn bare" style={{ marginLeft: 'auto' }} aria-label="Close filters" onClick={onClose}><Icon name="close" /></button></div>
      <div className="m-body">{children}</div>
      <div className="m-foot"><button className="btn full" onClick={onClose}>Show {count} {count === 1 ? 'item' : 'items'}</button></div>
    </div>
  );
}
