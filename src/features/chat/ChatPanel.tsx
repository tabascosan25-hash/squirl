import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { api, type ChatMessage, type User } from '../../api';
import { ago } from '../../lib/format';
import { userName } from '../../lib/user';

interface Props {
  listingId: string;
  user: User;
  peer: { id: string; name: string };
  onChanged: () => void;
  toast: (msg: string) => void;
}

const QUICK = ['Is this still available?', 'Can I pick up Saturday?', 'Would you take less?'];

/** The messages and the input of one conversation. Polls every 5 seconds while visible. */
export default function ChatPanel({ listingId, user, peer, onChanged, toast }: Props) {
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
    <>
      <div className="chat-log" ref={box} role="log" aria-live="polite">
        {messages?.map(m => (
          <div key={m.id} className={m.sender_id === user.id ? 'msg me' : 'msg'}>
            <p>{m.body}</p><span>{ago(m.created_at)}</span>
          </div>
        ))}
      </div>
      {messages?.length === 0 && <div className="chips dock-quick">{QUICK.map(t => <button key={t} type="button" className="chip" onClick={() => setText(t)}>{t}</button>)}</div>}
      <form className="chat-form" onSubmit={send}>
        <label htmlFor={'chat-' + listingId} className="hidden">Message</label>
        <input id={'chat-' + listingId} className="input" type="text" maxLength={1000} placeholder="Write a message" value={text} onChange={e => setText(e.target.value)} />
        <button className="btn outline" type="submit" disabled={sending}>Send</button>
      </form>
    </>
  );
}
