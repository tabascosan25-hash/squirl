import type { ReactNode } from 'react';
import type { User } from './api';
import Icon from './components/Icon';
import { initials } from './lib/format';
import { userName } from './lib/user';

interface Props {
  user: User;
  tab: 'browse' | 'selling' | 'saved';
  menuOpen: boolean;
  onHome: () => void;
  onTab: (tab: 'browse' | 'selling' | 'saved') => void;
  onSettings: () => void;
  onToggleMenu: () => void;
  onSignOut: () => void;
  onPost: () => void;
  cartCount: number;
  onCart: () => void;
  bell: ReactNode;
}

export default function Header({ user, tab, menuOpen, onHome, onTab, onSettings, onToggleMenu, onSignOut, onPost, cartCount, onCart, bell }: Props) {
  const picture = user.user_metadata?.avatar_url;
  return (
    <header className="top">
      <div className="top-l">
        <a className="logo" href="#" onClick={e => { e.preventDefault(); onHome(); }}>squirl</a>
        <nav className="nav" aria-label="Main">
          <button aria-current={tab === 'browse' ? 'page' : undefined} onClick={() => onTab('browse')}>Browse</button>
          <button aria-current={tab === 'saved' ? 'page' : undefined} onClick={() => onTab('saved')}>Saved</button>
        </nav>
      </div>
      <div className="top-r">
        <nav className="nav" aria-label="Seller">
          <button aria-current={tab === 'selling' ? 'page' : undefined} onClick={() => onTab('selling')}>Selling</button>
        </nav>
        {bell}
        <button className="iconbtn" aria-label={cartCount ? `Bag, ${cartCount} items` : 'Bag'} onClick={onCart}>
          <Icon name="cart" />{cartCount > 0 && <span className="badgecount">{cartCount}</span>}
        </button>
        <button className="btn" onClick={onPost}><Icon name="plus" /> Post an item</button>
        <button className="avatar" aria-label="Account" onClick={e => { e.stopPropagation(); onToggleMenu(); }}>
          {picture ? <img src={picture} alt="" referrerPolicy="no-referrer" /> : initials(userName(user))}
        </button>
      </div>
      {menuOpen && (
        <div className="menu">
          <div>{user.email}</div>
          <button onClick={onSettings}>Settings</button>
          <button onClick={onSignOut}>Sign out</button>
        </div>
      )}
    </header>
  );
}
