import type { Listing } from '../../api';
import Card from './Card';
import { CATEGORIES, CAT_ICON } from './categories';

export interface Filters { cat: string; q: string; showSold: boolean; mine: boolean }
export const DEFAULT_FILTERS: Filters = { cat: 'All', q: '', showSold: false, mine: false };

interface Props {
  listings: Listing[];
  loaded: boolean;
  userId: string;
  filters: Filters;
  onFilters: (patch: Partial<Filters>) => void;
  onOpen: (id: string) => void;
}

export default function Browse({ listings, loaded, userId, filters, onFilters, onOpen }: Props) {
  const { cat, q, showSold, mine } = filters;
  const query = q.trim().toLowerCase();
  const items = listings.filter(l =>
    (showSold || mine || l.status !== 'Sold') &&
    (cat === 'All' || l.category === cat) &&
    (!mine || l.seller_id === userId) &&
    (!query || (l.title + ' ' + l.description + ' ' + l.category).toLowerCase().includes(query)));

  return (
    <>
      <div className="tools">
        <div className="search">
          <span aria-hidden="true">🔍</span>
          <input type="search" placeholder="Search mini fridge, lamp, textbook…" autoComplete="off" aria-label="Search"
            value={q} onChange={e => onFilters({ q: e.target.value })} />
        </div>
        <div className="chips" role="toolbar" aria-label="Categories">
          {['All', ...CATEGORIES].map(c => (
            <button key={c} className="chip" aria-pressed={cat === c} onClick={() => onFilters({ cat: c })}>
              {c === 'All' ? '✨ All' : `${CAT_ICON[c]} ${c}`}
            </button>
          ))}
        </div>
        <div className="toggles">
          <label><input type="checkbox" checked={showSold} onChange={e => onFilters({ showSold: e.target.checked })} /> Show sold</label>
          <span>{items.length} item{items.length === 1 ? '' : 's'}</span>
        </div>
      </div>
      <main>
        <div className="grid">{items.map(l => <Card key={l.id} listing={l} onOpen={onOpen} />)}</div>
        {loaded && items.length === 0 && (
          <div className="empty">
            <div className="big">🐿️</div>
            <div>{mine ? "You haven't listed anything yet. Tap ＋ Sell to post your first item."
              : q || cat !== 'All' ? 'No matches. Try another search or category.'
              : 'No listings yet — be the first to sell something!'}</div>
          </div>
        )}
      </main>
    </>
  );
}
