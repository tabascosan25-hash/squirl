import { useLayoutEffect, useRef, type ReactNode } from 'react';
import type { User } from './api';
import Icon from './components/Icon';
import { CATEGORIES } from './features/listings/categories';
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
  cat: string;
  onCat: (cat: string) => void;
  bell: ReactNode;
}

export default function Header({ user, tab, menuOpen, onHome, onTab, onSettings, onToggleMenu, onSignOut, onPost, cartCount, onCart, cat, onCat, bell }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const set = () => document.documentElement.style.setProperty('--top-h', el.offsetHeight + 'px');
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const picture = user.user_metadata?.avatar_url;
  return (
    <div className="top-wrap" ref={wrap}>
    <header className="top">
      <div className="top-l">
        <a className="logo" href="#" onClick={e => { e.preventDefault(); onHome(); }}><img src="/icons/squirl-logo.png" alt="squirl" /></a>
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
    <nav className="cats" aria-label="Categories">
      {['All', ...CATEGORIES].map(c => <button key={c} aria-current={tab === 'browse' && cat === c ? 'page' : undefined} onClick={() => onCat(c)}>{c}</button>)}
    </nav>
    </div>
  );
}
