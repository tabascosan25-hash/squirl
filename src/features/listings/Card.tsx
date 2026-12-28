import { api, type Listing } from '../../api';
import { timeLeft } from '../../lib/deadline';
import { ago, money } from '../../lib/format';
import { CAT_ICON } from './categories';
import { priceLabel } from './price';

export default function Card({ listing: l, onOpen }: { listing: Listing; onOpen: (id: string) => void }) {
  const available = l.status === 'Available';
  const deadline = available ? l.offer_deadline : null;
  const left = deadline ? timeLeft(deadline) : null;
  const soon = deadline && new Date(deadline).getTime() - Date.now() < 3 * 864e5;
  const cover = l.photos?.[0];

  return (
    <button className="card" onClick={() => onOpen(l.id)}>
      <div className="thumb">
        {cover ? (
          <img key={cover} loading="lazy" decoding="async" alt="" src={api.thumbUrl(cover)}
            onError={e => {
              const img = e.currentTarget, full = api.photoUrl(cover);
              if (img.getAttribute('src') !== full) img.src = full; // older uploads have no thumbnail
            }} />
        ) : (CAT_ICON[l.category] || '📦')}
        {!available && <span className={`badge ${l.status.toLowerCase()}`}>{l.status}</span>}
        {available && l.top_offer >= 0 && <span className="badge offer">Offer {money(l.top_offer)}</span>}
        {deadline && (left == null
          ? <span className="badge dl">⌛ Seller choosing</span>
          : soon && <span className="badge dl">⏰ {left} left</span>)}
      </div>
      <div className="meta">
        <div className="price">{priceLabel(l)}</div>
        <div className="title">{l.title}</div>
        <div className="sub">{l.condition} · {ago(l.created_at)}{l.comment_count ? ` · 💬 ${l.comment_count}` : ''}</div>
      </div>
    </button>
  );
}
