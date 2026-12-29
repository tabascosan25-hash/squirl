import type { ChatThread, User } from '../../api';
import Icon from '../../components/Icon';
import { ago } from '../../lib/format';
import ChatPanel from './ChatPanel';

export interface Convo { listingId: string; title: string; peerId: string; peerName: string }
export interface ChatWindow extends Convo { min: boolean }
export const winKey = (c: Convo) => c.listingId + '|' + c.peerId;

interface Props {
  user: User;
  threads: ChatThread[];
  unread: number;
  listOpen: boolean;
  windows: ChatWindow[];
  onList: (open: boolean) => void;
  onOpen: (c: Convo) => void;
  onMin: (key: string) => void;
  onClose: (key: string) => void;
  onChanged: () => void;
  toast: (msg: string) => void;
}

/** Bottom-right messaging list, with one popup window per conversation beside it. Windows can be minimised to their bar. */
export default function ChatDock({ user, threads, unread, listOpen, windows, onList, onOpen, onMin, onClose, onChanged, toast }: Props) {
  const front = windows.length ? winKey(windows[windows.length - 1]) : '';
  return (
    <div className={'msgr' + (windows.some(w => !w.min) ? ' has-win' : '')}>
      <div className="chat-wins">
        {[...windows].reverse().map(w => {
          const key = winKey(w);
          return (
            <section key={key} className={'chat-win' + (w.min ? ' min' : '') + (key === front ? ' front' : '')} aria-label={`Chat with ${w.peerName}`}>
              <header className="win-bar">
                <button className="win-title" aria-expanded={!w.min} onClick={() => onMin(key)}>
                  <span className="avatar sm" aria-hidden="true">{w.peerName.slice(0, 1).toUpperCase()}</span>
                  <span className="dock-title"><h2>{w.peerName}</h2><span>{w.title}</span></span>
                </button>
                <button className="iconbtn bare" aria-label={w.min ? 'Expand chat' : 'Minimize chat'} onClick={() => onMin(key)}><Icon name={w.min ? 'up' : 'down'} /></button>
                <button className="iconbtn bare" aria-label="Close chat" onClick={() => onClose(key)}><Icon name="close" /></button>
              </header>
              {!w.min && <ChatPanel listingId={w.listingId} user={user} peer={{ id: w.peerId, name: w.peerName }} onChanged={onChanged} toast={toast} />}
            </section>
          );
        })}
      </div>
      <section className={'msgr-list' + (listOpen ? ' open' : '')} aria-label="Messaging">
        <button className="msgr-bar" aria-expanded={listOpen} aria-label={unread ? `Messaging, ${unread} unread` : 'Messaging'} onClick={() => onList(!listOpen)}>
          <Icon name="chat" size={20} />
          <span className="msgr-name">Messaging</span>
          {unread > 0 && <span className="badgecount">{unread > 9 ? '9+' : unread}</span>}
          <Icon name={listOpen ? 'down' : 'up'} />
        </button>
        {listOpen && (threads.length === 0 ? (
          <p className="dock-empty">No messages yet.</p>
        ) : (
          <div className="dock-list">
            {threads.map(t => (
              <button key={t.listing_id + '|' + t.other_id} className="dock-row"
                onClick={() => onOpen({ listingId: String(t.listing_id), title: t.listing_title, peerId: t.other_id, peerName: t.other_name })}>
                <span className="avatar sm" aria-hidden="true">{t.other_name.slice(0, 1).toUpperCase()}</span>
                <span className="grow">
                  <b style={{ fontWeight: t.unread ? 600 : 500 }}>{t.other_name}</b>
                  <span className="m clamp">{t.listing_title}: {t.last_body}</span>
                </span>
                <span className="m">{ago(t.last_at)}</span>
                {t.unread > 0 && <span className="tag solid">{t.unread}</span>}
              </button>
            ))}
          </div>
        ))}
      </section>
    </div>
  );
}
