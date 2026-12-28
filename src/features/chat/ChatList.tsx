import type { ChatThread } from '../../api';
import { ago } from '../../lib/format';

interface Props { threads: ChatThread[]; onOpen: (t: ChatThread) => void; selected: string | null }

export default function ChatList({ threads, onOpen, selected }: Props) {
  return (
    <div>
      <div className="page-head"><h1>Chats</h1><span>{threads.length} conversation{threads.length === 1 ? '' : 's'}</span></div>
      {threads.length === 0
        ? <p className="empty">No chats yet. Open an item and choose Message to start one.</p>
        : <div className="rows">{threads.map(t => {
            const key = t.listing_id + '|' + t.other_id;
            return (
              <button key={key} className="row thread-row" aria-current={selected === key ? 'true' : undefined} onClick={() => onOpen(t)}>
                <span className="grow">
                  <b style={{ fontWeight: t.unread ? 600 : 500 }}>{t.other_name}</b> <span className="m">about {t.listing_title}</span>
                  <span className="m clamp">{t.last_body}</span>
                </span>
                <span className="m">{ago(t.last_at)}</span>
                {t.unread > 0 && <span className="tag solid">{t.unread} new</span>}
              </button>
            );
          })}</div>}
    </div>
  );
}
