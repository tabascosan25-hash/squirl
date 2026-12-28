import { useState } from 'react';
import type { Listing } from '../../api';
import { CONDITIONS } from './categories';
import Card from './Card';

export type Sort = 'newest' | 'low' | 'high' | 'offers' | 'ending';
export interface Filters { cat: string; cond: string; q: string; sort: Sort; showSold: boolean; mine: boolean; minP: number; maxP: number | null }
export const DEFAULT_FILTERS: Filters = { cat: 'All', cond: 'Any', q: '', sort: 'newest', showSold: false, mine: false, minP: 0, maxP: null };
export const PAGE_SIZE = 9;

/** Upper end of the price slider: the highest asking price, rounded up to the next 10. */
export const priceBound = (listings: Listing[]) =>
  Math.max(10, Math.ceil(Math.max(0, ...listings.map(l => (l.price == null ? 0 : Number(l.price)))) / 10) * 10);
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
    (l.price == null ? f.minP === 0 : Number(l.price) >= f.minP && (f.maxP == null || Number(l.price) <= f.maxP)) &&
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
  onFilters: (patch: Partial<Filters>) => void;
}

/** Toolbar, a fixed 3 by 3 page of cards, and page buttons. Remount (key) when the filters change to return to page 1. */
export function Grid({ items, loaded, filters, selectedId, onOpen, onFilters }: GridProps) {
  const { mine, q, cat, cond } = filters;
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const cur = Math.min(page, pages);
  const from = (cur - 1) * PAGE_SIZE;
  const shown = items.slice(from, from + PAGE_SIZE);
  return (
    <>
      <div className="toolbar">
        <span>{items.length === 0 ? 'No items' : `Items ${from + 1} to ${from + shown.length} of ${items.length}`}</span>
        <label>Sort by
          <select value={filters.sort} onChange={e => onFilters({ sort: e.target.value as Sort })}>
            {SORTS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
      </div>
      <div className="grid">{shown.map(l => <Card key={l.id} listing={l} selected={String(l.id) === selectedId} onOpen={onOpen} />)}</div>
      {loaded && items.length === 0 && (
        <p className="empty">{mine ? 'You have not listed anything yet. Choose Post an item to list your first one.'
          : q || cat !== 'All' || cond !== 'Any' ? 'Nothing matches. Clear a filter or try another word.'
          : 'No listings yet. Be the first to post something.'}</p>
      )}
      {pages > 1 && (
        <nav className="pager" aria-label="Pages">
          <button aria-label="Previous page" disabled={cur === 1} onClick={() => setPage(cur - 1)}>&lt;</button>
          {Array.from({ length: pages }, (_, i) => i + 1).map(n => (
            <button key={n} aria-current={n === cur ? 'page' : undefined} onClick={() => setPage(n)}>{n}</button>
          ))}
          <button aria-label="Next page" disabled={cur === pages} onClick={() => setPage(cur + 1)}>&gt;</button>
        </nav>
      )}
    </>
  );
}
