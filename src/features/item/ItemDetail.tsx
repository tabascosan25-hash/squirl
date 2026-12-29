import { useCallback, useEffect, useRef, useState } from 'react';
import { api, type Comment, type Listing, type Status, type User } from '../../api';
import Icon from '../../components/Icon';
import { fmtDeadline, timeLeft } from '../../lib/deadline';
import { ago, money } from '../../lib/format';
import Avatar from '../../components/Avatar';
import { useSavedItems } from '../../lib/SavedContext';
import { showLength, useUnit } from '../../lib/units';
import { sizeLabel } from '../listings/details';
import Price from '../listings/SalePrice';
import Composer from './Composer';
import Gallery from './Gallery';

interface Props {
  listing: Listing;
  listings: Listing[];
  onChat: (peerId: string, peerName: string) => void;
  inCart: boolean;
  onCart: (id: string) => void;
  onBuy: (id: string) => void;
  onSimilar: () => void;
  user: User;
  onBack: () => void;
  onEdit: () => void;
  onDeleted: () => Promise<void>;
  onShop: (sellerId: string) => void;
  refresh: () => Promise<void>;
  toast: (msg: string) => void;
}

/** Render with key={listing.id} so one item's comments never appear under another. */
export default function ItemDetail({ listing: l, listings, onChat, inCart, onCart, onBuy, onSimilar, user, onBack, onEdit, onDeleted, onShop, refresh, toast }: Props) {
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [offerOpen, setOfferOpen] = useState(false);
  const { ids: savedIds, toggle: toggleSaved } = useSavedItems();
  const unit = useUnit();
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
  const d = l.details;
  const hearted = savedIds.includes(String(l.id));
  const was = Number(d?.was_price);
  const pctOff = l.price != null && was > Number(l.price) ? Math.round((1 - Number(l.price) / was) * 100) : 0;
  const sellerItems = listings.filter(x => x.seller_id === l.seller_id);
  const sold = sellerItems.filter(x => x.status === 'Sold').length;
  const lastActive = sellerItems.reduce((m, x) => (x.created_at > m ? x.created_at : m), l.created_at);
  const w = showLength(d?.width, unit), len = showLength(d?.length, unit);
  const tags = ['Available' === l.status ? '' : l.status, l.condition, sizeLabel(d), d?.brand ?? '', l.category, d?.gender ?? '', ...(d?.type ?? []), ...(d?.style ?? [])].filter(Boolean);
  const hashtags = [...(d?.style ?? []), ...(d?.type ?? [])].map(t => '#' + t.toLowerCase().replace(/\s+/g, ''));
  const buyable = !mine && l.status === 'Available';

  return (
    <div className="detail">
      <div className="detail-bar">
        <button className="back only-mobile" onClick={onBack}><Icon name="back" /> Back to browse</button>
        <span className="bar-r">
          <button className={'iconbtn bare' + (hearted ? ' on' : '')} aria-pressed={hearted} aria-label={hearted ? 'Remove from saved' : 'Save item'} onClick={() => toggleSaved(String(l.id))}><Icon name="heart" /></button>
          <button className="iconbtn bare only-desktop" aria-label="Close preview" onClick={onBack}><Icon name="close" /></button>
        </span>
      </div>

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

      <div className="tags">{tags.map((t, i) => <span key={t + i} className={i === 0 && l.status === 'Sold' ? 'tag solid' : 'tag'}>{t}</span>)}</div>
      <Gallery listing={l} />

      <div className="d-line">
        <h2>{l.title}</h2>
        <span className="d-price"><Price l={l} />{pctOff > 0 && <span className="off">{pctOff}% off</span>}</span>
      </div>

      {deadline && (
        <div className={left ? 'notice' : 'notice past'}>
          {left
            ? <><span><Icon name="clock" /> Best offers by <b>{fmtDeadline(deadline)}</b></span><span className="m">{left} left</span></>
            : <span>Deadline passed ({fmtDeadline(deadline)}).</span>}
        </div>
      )}

      {buyable && (
        <>
          <div className="act-row">
            <button className="btn offer" aria-expanded={offerOpen} onClick={() => setOfferOpen(o => !o)}>Make an offer</button>
            <button className="btn outline" disabled={inCart} onClick={() => onCart(String(l.id))}>{inCart ? 'In bag' : 'Add to bag'}</button>
          </div>
          {offerOpen && <Composer listing={l} user={user} onSent={async () => { await afterComment(); setOfferOpen(false); toast('Offer sent'); }} toast={toast} />}
          <button className="btn form full" onClick={() => onBuy(String(l.id))}>Buy now</button>
        </>
      )}
      {l.status === 'Sold' && <p className="notice past">Sold.</p>}

      <hr className="rule" />
      <div className="about">
        {l.description && <p className="desc">{l.description}</p>}
        <div className="rows">
          {d?.color && <div className="row"><span className="grow strong">Color</span><span className="m">{d.color}</span></div>}
          {(w || len) && <div className="row"><span className="grow strong">Dimensions</span><span className="m">{[w, len].filter(Boolean).join(' × ')} {unit}</span></div>}
          {l.contact && <div className="row"><span className="grow strong">Contact</span><span className="m">{l.contact}</span></div>}
          <div className="row"><span className="grow strong">Listed</span><span className="m">{ago(l.created_at)}</span></div>
        </div>
        {hashtags.length > 0 && <p className="hashtags">{hashtags.join(' ')}</p>}
      </div>

      {!mine && (
        <>
          <hr className="rule" />
          <div className="shop-box">
            <div className="seller-card">
              <Avatar name={l.seller_name} solid />
              <div className="who"><b>{l.seller_name}</b>
                <span className="m" style={{ display: 'block' }}>{sold > 0 ? `${sold} sold · ` : ''}Last listed {ago(lastActive)}</span>
              </div>
            </div>
            <div className="act-row">
              <button className="btn outline" onClick={() => onShop(l.seller_id)}>Visit shop</button>
              <button className="btn outline" onClick={() => onChat(l.seller_id, l.seller_name)}>Ask a question</button>
            </div>
          </div>
        </>
      )}

      <hr className="rule" />
      <button className="btn outline form full" onClick={onSimilar}>Sell a similar item</button>
    </div>
  );
}
