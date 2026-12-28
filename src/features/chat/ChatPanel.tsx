import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { api, type ChatMessage, type User } from '../../api';
import { ago } from '../../lib/format';
import { userName } from '../../lib/user';

interface Props {
  listingId: string;
  listingTitle: string;
  user: User;
  peer: { id: string; name: string };
  onClose?: () => void;
  onChanged: () => void;
  toast: (msg: string) => void;
}

const QUICK = ['Is this still available?', 'Can I pick up Saturday?', 'Would you take less?'];

/** Private chat about one listing between two people. Polls every 5 seconds while visible. */
export default function ChatPanel({ listingId, listingTitle, user, peer, onClose, onChanged, toast }: Props) {
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const count = useRef(0);

  const load = useCallback(async () => {
    try {
      const data = await api.chatMessages(listingId, peer.id);
      setMessages(data);
      if (data.some(m => m.sender_id === peer.id && !m.read_at)) { await api.markChatRead(listingId, peer.id); onChanged(); }
    } catch { toast('Could not load the chat'); }
  }, [listingId, peer.id, onChanged, toast]);

  useEffect(() => {
    void load();
    const id = window.setInterval(() => { if (document.visibilityState === 'visible') void load(); }, 5000);
    return () => window.clearInterval(id);
  }, [load]);

  useEffect(() => {
    if (!messages || messages.length === count.current) return;
    count.current = messages.length;
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [messages]);

  async function send(e: FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setSending(true);
    try {
      await api.sendChat({ listing_id: listingId, recipient_id: peer.id, sender_name: userName(user), body });
      setText('');
      await load();
      onChanged();
    } catch (err) { toast('Could not send: ' + (err as Error).message); }
    finally { setSending(false); }
  }

  return (
    <section className="box soft chat" aria-label={`Chat with ${peer.name}`}>
      <div className="chat-head">
        <div><p className="eyebrow">Private chat</p><p className="strong">{peer.name} <span className="m">about {listingTitle}</span></p></div>
        {onClose && <button className="link" onClick={onClose}>Close</button>}
      </div>
      <div className="chat-log" ref={box} role="log" aria-live="polite">
        {messages?.length === 0 && <p className="help">No messages yet. Say hello.</p>}
        {messages?.map(m => (
          <div key={m.id} className={m.sender_id === user.id ? 'msg me' : 'msg'}>
            <p>{m.body}</p><span>{ago(m.created_at)}</span>
          </div>
        ))}
      </div>
      <div className="chips">{QUICK.map(t => <button key={t} type="button" className="chip" onClick={() => setText(t)}>{t}</button>)}</div>
      <form className="chat-form" onSubmit={send}>
        <label className="label" htmlFor={'chat-' + listingId} style={{ display: 'none' }}>Message</label>
        <input id={'chat-' + listingId} className="input" type="text" maxLength={1000} placeholder="Write a message" value={text} onChange={e => setText(e.target.value)} />
        <button className="btn outline" type="submit" disabled={sending}>Send</button>
      </form>
      <p className="help">Only you and {peer.name} can see this chat.</p>
    </section>
  );
}
