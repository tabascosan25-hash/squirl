import { useCallback, useEffect, useRef, useState } from 'react';
import { api, type Comment, type Listing, type Status, type User } from '../../api';
import Avatar from '../../components/Avatar';
import Sheet from '../../components/Sheet';
import { fmtDeadline, timeLeft } from '../../lib/deadline';
import { ago, money } from '../../lib/format';
import { CAT_ICON } from '../listings/categories';
import { priceLabel, priceSub } from '../listings/price';
import Composer from './Composer';
import Gallery from './Gallery';

interface Props {
  listing: Listing;
  user: User;
  hidden: boolean;
  onClose: () => void;
  onEdit: () => void;
  onDeleted: () => Promise<void>;
  refresh: () => Promise<void>;
  toast: (msg: string) => void;
}

/** Render with key={listing.id} so one item's comments never appear under another. */
export default function ItemSheet({ listing: l, user, hidden, onClose, onEdit, onDeleted, refresh, toast }: Props) {
  const [comments, setComments] = useState<Comment[] | null>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const scrollToEnd = useRef(false);
  const alive = useRef(true);
  const mine = l.seller_id === user.id;

  const loadComments = useCallback(async () => {
    try {
      const data = await api.comments(l.id);
      if (alive.current) setComments(data);
    } catch {
      if (alive.current) { setComments([]); toast('Could not load comments'); }
    }
  }, [l.id, toast]);

  useEffect(() => {
    alive.current = true;
    void loadComments();
    return () => { alive.current = false; };
  }, [loadComments]);

  useEffect(() => {
    if (!scrollToEnd.current || !sheet.current) return;
    scrollToEnd.current = false;
    sheet.current.scrollTop = sheet.current.scrollHeight;
  }, [comments]);

  async function afterComment() {
    await refresh();
    scrollToEnd.current = true;
    await loadComments();
  }

  async function setStatus(status: Status) {
    try { await api.setStatus(l.id, status); toast('Marked ' + status); await refresh(); }
    catch (err) { toast('Could not update: ' + (err as Error).message); }
  }

  async function remove() {
    if (!confirm('Delete this listing and its comments?')) return;
    try { await api.deleteListing(l); await onDeleted(); toast('Listing deleted'); }
    catch (err) { toast('Could not delete: ' + (err as Error).message); }
  }

  async function removeComment(id: string) {
    try { await api.deleteComment(id); await afterComment(); }
    catch { toast('Could not delete'); }
  }

  const top = (comments ?? []).filter(c => c.offer != null)
    .reduce<Comment | null>((a, c) => (a == null || Number(c.offer) > Number(a.offer) ? c : a), null);
  const deadline = l.status === 'Available' ? l.offer_deadline : null;
  const left = deadline ? timeLeft(deadline) : null;

  return (
    <Sheet title={l.title} headId="itemHead" hidden={hidden} onClose={onClose} sheetRef={sheet}>
      <Gallery listing={l} />
      <div className="d-price">{priceLabel(l)}</div>
      <div className="d-sub">{priceSub(l)}</div>
      {deadline && (left
        ? <div className="deadline">⏰ Best offers by <b>{fmtDeadline(deadline)}</b> · {left} left</div>
        : <div className="deadline past">⌛ The offer deadline ({fmtDeadline(deadline)}) has passed and the seller is choosing. Late offers are still welcome.</div>)}
      <div className="d-title">{l.title}</div>
      <div className="pills">
        <span className={`pill status-${l.status}`}>{l.status}</span>
        <span className="pill">{CAT_ICON[l.category] || ''} {l.category}</span>
        <span className="pill">{l.condition}</span>
      </div>
      {l.description && <div className="desc">{l.description}</div>}
      <div className="seller">
        <Avatar name={l.seller_name} />
        <div className="who">
          <b>{l.seller_name}{mine ? ' (you)' : ''}</b>
          <span>Listed {ago(l.created_at)}{l.contact ? ` · Contact: ${l.contact}` : ''}</span>
        </div>
      </div>
      {mine && (
        <div className="owner-tools">
          <b style={{ fontSize: 13 }}>Your listing:</b>
          <select aria-label="Status" value={l.status} onChange={e => setStatus(e.target.value as Status)}>
            {['Available', 'Reserved', 'Sold'].map(s => <option key={s}>{s}</option>)}
          </select>
          <button className="btn small ghost" onClick={onEdit}>Edit</button>
          <button className="btn small ghost" onClick={remove}>Delete</button>
        </div>
      )}
      {top && <div className="topoffer">🏷️ <span>Top offer <b>{money(top.offer)}</b> by {top.user_name}</span></div>}
      <h3>Questions &amp; offers{comments && ` (${comments.length})`}</h3>
      <div>
        {comments?.length === 0 && <div className="hint">No comments yet. Ask a question or make an offer!</div>}
        {comments?.map(c => (
          <div className="comment" key={c.id}>
            <Avatar name={c.user_name} />
            <div className="c-body">
              <div className="c-top">
                <b>{c.user_name}</b>{c.user_id === l.seller_id ? ' · seller' : ''} · {ago(c.created_at)}
                {c.user_id === user.id && <> · <button className="c-del" onClick={() => removeComment(c.id)}>delete</button></>}
              </div>
              <div className="c-text">
                {c.offer != null && (l.offer_deadline && c.created_at > l.offer_deadline
                  ? <span className="offer-tag late">Late offer {money(c.offer)}</span>
                  : <span className="offer-tag">Offer {money(c.offer)}</span>)}
                {c.body}
              </div>
              {c.contact && <div className="c-contact">📩 {c.contact} <span>· {mine ? 'only you can see this' : 'only the seller sees this'}</span></div>}
            </div>
          </div>
        ))}
      </div>
      {l.status === 'Sold'
        ? <div className="hint" style={{ marginTop: 12 }}>This item is sold.</div>
        : <Composer listing={l} user={user} onSent={afterComment} toast={toast} />}
    </Sheet>
  );
}
