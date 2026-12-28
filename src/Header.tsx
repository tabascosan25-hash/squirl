import type { ReactNode } from 'react';
import type { User } from './api';
import { initials } from './lib/format';
import { userName } from './lib/user';

interface Props {
  user: User;
  mine: boolean;
  menuOpen: boolean;
  onHome: () => void;
  onToggleMine: () => void;
  onToggleMenu: () => void;
  onSignOut: () => void;
  bell: ReactNode;
}

export default function Header({ user, mine, menuOpen, onHome, onToggleMine, onToggleMenu, onSignOut, bell }: Props) {
  const picture = user.user_metadata?.avatar_url;
  return (
    <header>
      <div className="bar">
        <a className="logo" href="#" onClick={e => { e.preventDefault(); onHome(); }}>🐿️ Squirl <small>DePauw</small></a>
        <div className="spacer" />
        {bell}
        <button className="btn small ghost" onClick={onToggleMine}>{mine ? 'All items' : 'My items'}</button>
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
