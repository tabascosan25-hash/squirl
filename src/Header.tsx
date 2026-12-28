import type { ReactNode } from 'react';
import type { User } from './api';
import Icon from './components/Icon';
import { initials } from './lib/format';
import { userName } from './lib/user';

interface Props {
  user: User;
  tab: 'browse' | 'selling' | 'chats';
  chatUnread: number;
  menuOpen: boolean;
  onHome: () => void;
  onTab: (tab: 'browse' | 'selling' | 'chats') => void;
  onSettings: () => void;
  onToggleMenu: () => void;
  onSignOut: () => void;
  onPost: () => void;
  bell: ReactNode;
}

export default function Header({ user, tab, chatUnread, menuOpen, onHome, onTab, onSettings, onToggleMenu, onSignOut, onPost, bell }: Props) {
  const picture = user.user_metadata?.avatar_url;
  return (
    <header className="top">
      <div className="top-l">
        <a className="logo" href="#" onClick={e => { e.preventDefault(); onHome(); }}>squirl</a>
        <nav className="nav" aria-label="Main">
          <button aria-current={tab === 'browse' ? 'page' : undefined} onClick={() => onTab('browse')}>Browse</button>
          <button aria-current={tab === 'selling' ? 'page' : undefined} onClick={() => onTab('selling')}>Selling</button>
          <button aria-current={tab === 'chats' ? 'page' : undefined} onClick={() => onTab('chats')}>Chats{chatUnread > 0 && <span className="count"> {chatUnread}</span>}</button>
        </nav>
      </div>
      <div className="top-r">
        {bell}
        <button className="btn" onClick={onPost}><Icon name="plus" /> Post an item</button>
        <button className="avatar" aria-label="Account" onClick={e => { e.stopPropagation(); onToggleMenu(); }}>
          {picture ? <img src={picture} alt="" referrerPolicy="no-referrer" /> : initials(userName(user))}
        </button>
      </div>
      {menuOpen && (
        <div className="menu">
          <div>{user.email}</div>
          <button onClick={onSettings}>Notification settings</button>
          <button onClick={onSignOut}>Sign out</button>
        </div>
      )}
    </header>
  );
}
