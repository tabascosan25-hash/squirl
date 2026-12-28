import type { Listing } from '../../api';
import { CONDITIONS } from './categories';
import Card from './Card';

export type Sort = 'newest' | 'low' | 'high' | 'offers' | 'ending';
export interface Filters { cat: string; cond: string; q: string; sort: Sort; showSold: boolean; mine: boolean }
export const DEFAULT_FILTERS: Filters = { cat: 'All', cond: 'Any', q: '', sort: 'newest', showSold: false, mine: false };
export const CONDITION_OPTIONS = ['Any', ...CONDITIONS];
export const SORTS: [Sort, string][] = [
  ['newest', 'Newest'], ['low', 'Price: low'], ['high', 'Price: high'], ['offers', 'Most offers'], ['ending', 'Ending soon'],
];

export function applyFilters(listings: Listing[], f: Filters, userId: string): Listing[] {
  const query = f.q.trim().toLowerCase();
  const items = listings.filter(l =>
    (f.showSold || f.mine || l.status !== 'Sold') &&
    (f.cat === 'All' || l.category === f.cat) &&
    (f.cond === 'Any' || l.condition === f.cond) &&
    (!f.mine || l.seller_id === userId) &&
    (!query || (l.title + ' ' + l.description + ' ' + l.category).toLowerCase().includes(query)));
  const price = (l: Listing) => (l.price == null ? Infinity : Number(l.price));
  const ends = (l: Listing) => (l.status === 'Available' && l.offer_deadline ? new Date(l.offer_deadline).getTime() : Infinity);
  const newest = (a: Listing, b: Listing) => b.created_at.localeCompare(a.created_at);
  switch (f.sort) {
    case 'low': return items.sort((a, b) => price(a) - price(b) || newest(a, b));
    case 'high': return items.sort((a, b) => (b.price == null ? -1 : Number(b.price)) - (a.price == null ? -1 : Number(a.price)) || newest(a, b));
    case 'offers': return items.sort((a, b) => b.comment_count - a.comment_count || newest(a, b));
    case 'ending': {
      const now = Date.now();
      const key = (l: Listing) => { const e = ends(l); return e < now ? Infinity : e; }; // passed deadlines go last
      return items.sort((a, b) => key(a) - key(b) || newest(a, b));
    }
    default: return items.sort(newest);
  }
}

interface GridProps {
  items: Listing[];
  loaded: boolean;
  filters: Filters;
  selectedId: string | null;
  onOpen: (id: string) => void;
}

export function Grid({ items, loaded, filters, selectedId, onOpen }: GridProps) {
  const { mine, q, cat, cond } = filters;
  return (
    <>
      <div className="grid">{items.map(l => <Card key={l.id} listing={l} selected={String(l.id) === selectedId} onOpen={onOpen} />)}</div>
      {loaded && items.length === 0 && (
        <p className="empty">{mine ? 'You have not listed anything yet. Choose Post an item to list your first one.'
          : q || cat !== 'All' || cond !== 'Any' ? 'Nothing matches. Clear a filter or try another word.'
          : 'No listings yet. Be the first to post something.'}</p>
      )}
    </>
  );
}
