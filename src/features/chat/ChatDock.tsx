import type { ChatThread, User } from '../../api';
import Icon from '../../components/Icon';
import { ago } from '../../lib/format';
import ChatPanel from './ChatPanel';

export interface Convo { listingId: string; title: string; peerId: string; peerName: string }

interface Props {
  user: User;
  threads: ChatThread[];
  unread: number;
  open: boolean;
  convo: Convo | null;
  onOpen: (open: boolean) => void;
  onConvo: (c: Convo | null) => void;
  onChanged: () => void;
  toast: (msg: string) => void;
}

/** Messages icon at the bottom right that opens a docked box: conversation list, then one conversation. */
export default function ChatDock({ user, threads, unread, open, convo, onOpen, onConvo, onChanged, toast }: Props) {
  if (!open) {
    return (
      <button className="dock-fab" aria-label={unread ? `Messages, ${unread} unread` : 'Messages'} onClick={() => onOpen(true)}>
        <Icon name="chat" size={22} />
        {unread > 0 && <span className="badgecount">{unread > 9 ? '9+' : unread}</span>}
      </button>
    );
  }
  return (
    <section className="dock-box" aria-label="Messages">
      <header className="dock-head">
        {convo && <button className="iconbtn bare" aria-label="Back to messages" onClick={() => onConvo(null)}><Icon name="back" /></button>}
        <div className="dock-title">
          <h2>{convo ? convo.peerName : 'Messages'}</h2>
          {convo && <span>{convo.title}</span>}
        </div>
        <button className="iconbtn bare" aria-label="Close messages" onClick={() => onOpen(false)}><Icon name="close" /></button>
      </header>
      {convo ? (
        <ChatPanel key={convo.listingId + convo.peerId} listingId={convo.listingId} user={user} peer={{ id: convo.peerId, name: convo.peerName }} onChanged={onChanged} toast={toast} />
      ) : threads.length === 0 ? (
        <p className="dock-empty">No messages yet.</p>
      ) : (
        <div className="dock-list">
          {threads.map(t => (
            <button key={t.listing_id + '|' + t.other_id} className="dock-row"
              onClick={() => onConvo({ listingId: String(t.listing_id), title: t.listing_title, peerId: t.other_id, peerName: t.other_name })}>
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
      )}
    </section>
  );
}
