import { useCallback, useEffect, useRef, useState } from 'react';
import { api, type Comment, type Listing, type Status, type User } from '../../api';
import Avatar from '../../components/Avatar';
import Icon from '../../components/Icon';
import { fmtDeadline, timeLeft } from '../../lib/deadline';
import { ago, money } from '../../lib/format';
import { detailRows } from '../listings/details';
import { priceLabel } from '../listings/price';
import Composer from './Composer';
import Gallery from './Gallery';

interface Props {
  listing: Listing;
  onChat: (peerId: string, peerName: string) => void;
  inCart: boolean;
  onCart: (id: string) => void;
  user: User;
  onBack: () => void;
  onEdit: () => void;
  onDeleted: () => Promise<void>;
  onShop: (sellerId: string) => void;
  refresh: () => Promise<void>;
  toast: (msg: string) => void;
}

/** Render with key={listing.id} so one item's comments never appear under another. */
export default function ItemDetail({ listing: l, onChat, inCart, onCart, user, onBack, onEdit, onDeleted, onShop, refresh, toast }: Props) {
  const [comments, setComments] = useState<Comment[] | null>(null);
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

  async function afterComment() {
    await refresh();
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

  const visible = (comments ?? []).filter(c => mine || c.user_id === user.id);
  const offers = visible.filter(c => c.offer != null).sort((a, b) => Number(b.offer) - Number(a.offer));
  const top = offers[0] ?? null;
  const deadline = l.status === 'Available' ? l.offer_deadline : null;
  const left = deadline ? timeLeft(deadline) : null;
  const rows = detailRows(l.details);

  return (
    <div className="detail">
      <div className="detail-bar">
        <button className="back only-mobile" onClick={onBack}><Icon name="back" /> Back to browse</button>
        <button className="iconbtn bare only-desktop" aria-label="Close preview" onClick={onBack}><Icon name="close" /></button>
      </div>
      <div className="d-head"><h2>{l.title}</h2><span className="p">{priceLabel(l)}</span></div>

      {mine && (
        <div className="owner">
          <div className="status-row">
            <select aria-label="Status" value={l.status} onChange={e => setStatus(e.target.value as Status)}>
              {['Available', 'Reserved', 'Sold'].map(s => <option key={s}>{s}</option>)}
            </select>
            <button className="btn outline" onClick={onEdit}>Edit listing</button>
            <button className="btn quiet" onClick={remove}>Remove listing</button>
          </div>
          <div className="stats">
            <div><b>{offers.length}</b><span>Offers</span></div>
            <div><b>{top ? money(top.offer) : 'None'}</b><span>Top offer</span></div>
            <div><b>{comments ? comments.length : l.comment_count}</b><span>Comments</span></div>
          </div>
          <p className="eyebrow">Offers inbox</p>
          {comments && offers.length === 0 && <p className="empty-note">No offers yet.</p>}
          <div className="rows">
            {offers.map(o => (
              <div className="row" key={o.id} style={{ alignItems: 'center' }}>
                <span className="grow">
                  <button className="link" aria-label={`Chat with ${o.user_name}`} onClick={() => onChat(o.user_id, o.user_name)}>{o.user_name}</button>
                  <span className="m" style={{ display: 'block' }}>
                    {l.price ? `${Math.round(Number(o.offer) / Number(l.price) * 100)}% of asking · ` : ''}{ago(o.created_at)}{o.contact ? ` · ${o.contact}` : ''}
                  </span>
                </span>
                <span className="strong">{money(o.offer)}</span>
                <button className="link" aria-label={`Remove offer from ${o.user_name}`} onClick={() => removeComment(o.id)}>Remove</button>
              </div>
            ))}
          </div>
        </div>
      )}

      <Gallery listing={l} />
      <div className="tags">
        <span className={l.status === 'Sold' ? 'tag solid' : 'tag'}>{l.status}</span>
        <span className="tag">{l.condition}</span>
        <span className="tag">{l.category}</span>
        {l.top_offer >= 0 && l.status === 'Available' && <span className="tag hl">Top offer {money(l.top_offer)}</span>}
      </div>
      {deadline && (left
        ? <div className="notice"><Icon name="clock" /> Best offers by <b>{fmtDeadline(deadline)}</b>. {left} left.</div>
        : <div className="notice past">Deadline passed ({fmtDeadline(deadline)}).</div>)}
      {l.description && <p className="desc">{l.description}</p>}
      <div className="rows">
        <div className="row"><span className="grow strong">Condition</span><span className="m">{l.condition}</span></div>
        {rows.map(([k, v]) => <div className="row" key={k}><span className="grow strong">{k}</span><span className="m">{v}</span></div>)}
        <div className="row"><span className="grow strong">Listed</span><span className="m">{ago(l.created_at)}</span></div>
        {l.contact && <div className="row"><span className="grow strong">Contact</span><span className="m">{l.contact}</span></div>}
      </div>

      {!mine && (
        <div className="seller-card">
          <Avatar name={l.seller_name} solid />
          <div className="who"><b>{l.seller_name}</b></div>
          <button className="link" aria-label={`View ${l.seller_name}'s shop`} onClick={() => onShop(l.seller_id)}>View shop</button>
        </div>
      )}

      {!mine && l.status === 'Available' && (
        <button className="btn outline form" disabled={inCart} onClick={() => onCart(String(l.id))}>{inCart ? 'In cart' : 'Add to cart'}</button>
      )}
      {l.status === 'Sold'
        ? <p className="notice past">Sold.</p>
        : <Composer listing={l} user={user} onSent={afterComment} toast={toast} onChat={() => onChat(l.seller_id, l.seller_name)} />}
    </div>
  );
}
