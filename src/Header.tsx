import type { ReactNode } from 'react';
import type { User } from './api';
import Icon from './components/Icon';
import { initials } from './lib/format';
import { userName } from './lib/user';

interface Props {
  user: User;
  mine: boolean;
  menuOpen: boolean;
  onHome: () => void;
  onToggleMine: (mine: boolean) => void;
  onToggleMenu: () => void;
  onSignOut: () => void;
  onPost: () => void;
  bell: ReactNode;
}

export default function Header({ user, mine, menuOpen, onHome, onToggleMine, onToggleMenu, onSignOut, onPost, bell }: Props) {
  const picture = user.user_metadata?.avatar_url;
  return (
    <header className="top">
      <div className="top-l">
        <a className="logo" href="#" onClick={e => { e.preventDefault(); onHome(); }}>squirl</a>
        <nav className="nav" aria-label="Main">
          <button aria-current={mine ? undefined : 'page'} onClick={() => onToggleMine(false)}>Browse</button>
          <button aria-current={mine ? 'page' : undefined} onClick={() => onToggleMine(true)}>Selling</button>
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
          <button onClick={onSignOut}>Sign out</button>
        </div>
      )}
    </header>
  );
}
