import { api, type Listing } from '../../api';
import Icon from '../../components/Icon';
import { timeLeft } from '../../lib/deadline';
import { money } from '../../lib/format';
import { useSavedItems } from '../../lib/SavedContext';
import { sizeLabel } from './details';
import Price from './SalePrice';
import { priceLabel } from './price';

interface Props { listing: Listing; selected?: boolean; onOpen: (id: string) => void }

export default function Card({ listing: l, selected, onOpen }: Props) {
  const available = l.status === 'Available';
  const deadline = available ? l.offer_deadline : null;
  const left = deadline ? timeLeft(deadline) : null;
  const soon = deadline && new Date(deadline).getTime() - Date.now() < 3 * 864e5;
  const cover = l.photos?.[0];
  const { ids, toggle } = useSavedItems();
  const hearted = ids.includes(String(l.id));

  return (
    <div className="card" aria-current={selected ? 'true' : undefined}>
    <button className="card-main" aria-label={`${l.title}, ${priceLabel(l)}`} onClick={() => onOpen(l.id)}>
      <div className="thumb">
        {cover ? (
          <img key={cover} loading="lazy" decoding="async" alt="" src={api.thumbUrl(cover)}
            onError={e => {
              const img = e.currentTarget, full = api.photoUrl(cover);
              if (img.getAttribute('src') !== full) img.src = full; // older uploads have no thumbnail
            }} />
        ) : <Icon name="box" size={56} />}
        <div className="tags">
          {!available && <span className="tag solid">{l.status}</span>}
          {available && l.top_offer >= 0 && <span className="tag hl">Offer {money(l.top_offer)}</span>}
          {deadline && (left == null ? <span className="tag">Seller choosing</span> : soon && <span className="tag">{left} left</span>)}
        </div>
      </div>
      <span className="s"><span>{l.details?.brand}</span><span>{sizeLabel(l.details)}</span></span>
      <span className="t">{l.title}</span>
      <b className="pr"><Price l={l} /></b>
    </button>
    <button className={'heart' + (hearted ? ' on' : '')} aria-pressed={hearted} aria-label={hearted ? 'Remove from saved' : 'Save item'} onClick={() => toggle(String(l.id))}><Icon name="heart" /></button>
    </div>
  );
}
