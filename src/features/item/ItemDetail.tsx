import { useCallback, useEffect, useRef, useState } from 'react';
import { api, type ChatThread, type Comment, type Listing, type Status, type User } from '../../api';
import Avatar from '../../components/Avatar';
import Icon from '../../components/Icon';
import { fmtDeadline, timeLeft } from '../../lib/deadline';
import { ago, money } from '../../lib/format';
import { priceLabel, priceSub } from '../listings/price';
import ChatPanel from '../chat/ChatPanel';
import Composer from './Composer';
import Gallery from './Gallery';

interface Props {
  listing: Listing;
  listings: Listing[];
  viewedIds: string[];
  threads: ChatThread[];
  initialPeer: { id: string; name: string } | null;
  onChatChanged: () => void;
  user: User;
  onBack: () => void;
  onEdit: () => void;
  onDeleted: () => Promise<void>;
  onOpen: (id: string) => void;
  onShop: (sellerId: string) => void;
  refresh: () => Promise<void>;
  toast: (msg: string) => void;
}

function Minis({ label, items, onOpen }: { label: string; items: Listing[]; onOpen: (id: string) => void }) {
  if (!items.length) return null;
  return (
    <div className="section-gap">
      <p className="eyebrow">{label}</p>
      <div className="minis">
        {items.map(m => (
          <button key={m.id} onClick={() => onOpen(m.id)} aria-label={`${m.title}, ${priceLabel(m)}`}>
            <span className="thumb">
              {m.photos?.[0] ? <img loading="lazy" alt="" src={api.thumbUrl(m.photos[0])} onError={e => { const i = e.currentTarget, full = api.photoUrl(m.photos![0]); if (i.getAttribute('src') !== full) i.src = full; }} /> : <Icon name="box" size={24} />}
            </span>
            <b>{priceLabel(m)}</b>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Render with key={listing.id} so one item's comments never appear under another. */
export default function ItemDetail({ listing: l, listings, viewedIds, threads, initialPeer, onChatChanged, user, onBack, onEdit, onDeleted, onOpen, onShop, refresh, toast }: Props) {
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [peer, setPeer] = useState<{ id: string; name: string } | null>(initialPeer);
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

  const offers = (comments ?? []).filter(c => c.offer != null).sort((a, b) => Number(b.offer) - Number(a.offer));
  const top = offers[0] ?? null;
  const deadline = l.status === 'Available' ? l.offer_deadline : null;
  const left = deadline ? timeLeft(deadline) : null;
  const suggested = [...listings.filter(x => x.id !== l.id && x.status === 'Available')]
    .sort((a, b) => Number(b.category === l.category) - Number(a.category === l.category) || b.created_at.localeCompare(a.created_at)).slice(0, 4);
  const viewed = viewedIds.filter(id => id !== String(l.id)).map(id => listings.find(x => String(x.id) === id)).filter((x): x is Listing => !!x).slice(0, 4);

  return (
    <div className="detail">
      <button className="back only-mobile" onClick={onBack}><Icon name="back" /> Back to browse</button>
      <Gallery listing={l} />
      <div className="d-head"><h2>{l.title}</h2><span className="p">{priceLabel(l)}</span></div>
      <p className="d-sub">{priceSub(l)}</p>
      <div className="tags">
        <span className={l.status === 'Sold' ? 'tag solid' : 'tag'}>{l.status}</span>
        <span className="tag">{l.condition}</span>
        <span className="tag">{l.category}</span>
        {top && <span className="tag hl">Top offer {money(top.offer)}</span>}
      </div>
      {deadline && (left
        ? <div className="notice"><Icon name="clock" /> Best offers by <b>{fmtDeadline(deadline)}</b>. {left} left.</div>
        : <div className="notice past">The offer deadline ({fmtDeadline(deadline)}) has passed and the seller is choosing. Late offers are still welcome.</div>)}
      {l.description && <p className="desc">{l.description}</p>}
      <div className="rows">
        <div className="row"><span className="grow strong">Condition</span><span className="m">{l.condition}</span></div>
        <div className="row"><span className="grow strong">Listed</span><span className="m">{ago(l.created_at)}</span></div>
        {l.contact && <div className="row"><span className="grow strong">Contact</span><span className="m">{l.contact}</span></div>}
      </div>

      <div className="seller-card">
        <Avatar name={l.seller_name} solid />
        <div className="who"><b>{l.seller_name}{mine ? ' (you)' : ''}</b><span className="m">Student seller</span></div>
        <button className="link" aria-label={`View ${l.seller_name}'s shop`} onClick={() => onShop(l.seller_id)}>View shop</button>
      </div>

      {mine && (
        <div className="box soft">
          <p className="eyebrow">Your listing</p>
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
          <p className="eyebrow" style={{ marginTop: 8 }}>Offers inbox</p>
          {comments && offers.length === 0 && <p className="empty-note">No offers yet. Share the listing to get the first one.</p>}
          <div className="rows">
            {offers.map(o => (
              <div className="row" key={o.id} style={{ alignItems: 'center' }}>
                <span className="grow"><b style={{ fontWeight: 500 }}>{o.user_name}</b><span className="m" style={{ display: 'block' }}>
                  {l.price ? `${Math.round(Number(o.offer) / Number(l.price) * 100)}% of asking · ` : ''}{ago(o.created_at)}
                  {o.contact ? ` · ${o.contact}` : ''}</span></span>
                <span className="strong">{money(o.offer)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {mine && (
        <div className="section-gap">
          <p className="eyebrow">Chats about this item</p>
          {threads.filter(t => String(t.listing_id) === String(l.id)).length === 0 && <p className="empty-note">No chats yet. Buyers who message you will show up here.</p>}
          <div className="rows">
            {threads.filter(t => String(t.listing_id) === String(l.id)).map(t => (
              <button key={t.other_id} className="row" aria-current={peer?.id === t.other_id ? 'true' : undefined} onClick={() => setPeer({ id: t.other_id, name: t.other_name })}>
                <span className="grow"><b style={{ fontWeight: 500 }}>{t.other_name}</b><span className="m clamp">{t.last_body}</span></span>
                {t.unread > 0 && <span className="tag solid">{t.unread} new</span>}
              </button>
            ))}
          </div>
        </div>
      )}
      {peer && <ChatPanel key={peer.id} listingId={String(l.id)} listingTitle={l.title} user={user} peer={peer} onClose={() => setPeer(null)} onChanged={onChatChanged} toast={toast} />}

      {l.status === 'Sold'
        ? <p className="notice past">This item is sold.</p>
        : <Composer listing={l} user={user} onSent={afterComment} toast={toast} onChat={() => setPeer({ id: l.seller_id, name: l.seller_name })} />}

      <div className="section-gap">
        <p className="eyebrow">Questions and offers{comments && ` (${comments.length})`}</p>
        {comments?.length === 0 && <p className="empty-note">No comments yet. Ask a question or make an offer.</p>}
        <div className="thread">
          {comments?.map(c => (
            <div className="comment" key={c.id}>
              <Avatar name={c.user_name} small />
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
                {c.contact && <div className="c-contact">{c.contact} <span>· {mine ? 'only you can see this' : 'only the seller sees this'}</span></div>}
              </div>
            </div>
          ))}
        </div>
      </div>

      <Minis label="Suggested for you" items={suggested} onOpen={onOpen} />
      <Minis label="Recently viewed" items={viewed} onOpen={onOpen} />
    </div>
  );
}
