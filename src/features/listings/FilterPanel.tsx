import type { Listing } from '../../api';
import Icon from '../../components/Icon';
import { money } from '../../lib/format';
import { CATEGORIES } from './categories';
import { CONDITION_OPTIONS, priceBound, type Filters } from './Browse';
import { justOffered, topSellers } from './insights';

interface Props {
  listings: Listing[];
  filters: Filters;
  onFilters: (patch: Partial<Filters>) => void;
  onOpen: (id: string) => void;
  onShop: (sellerId: string) => void;
  onPost: () => void;
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><p className="eyebrow" style={{ marginBottom: 8 }}>{label}</p>{children}</div>;
}

export default function FilterPanel({ listings, filters, onFilters, onOpen, onShop, onPost }: Props) {
  const sellers = topSellers(listings);
  const offered = justOffered(listings);
  const { q, cat, cond, showSold, minP } = filters;
  const bound = priceBound(listings);
  const maxP = Math.min(filters.maxP ?? bound, bound);
  const lo = Math.min(minP, maxP);
  return (
    <div className="filters">
      <Group label="Search">
        <div className="search">
          <Icon name="search" />
          <input type="search" placeholder="Fridge, lamp, textbook" autoComplete="off" aria-label="Search"
            value={q} onChange={e => onFilters({ q: e.target.value })} />
        </div>
      </Group>
      <Group label="Categories">
        <ul className="plain" aria-label="Category">
          {['All', ...CATEGORIES].map(c => <li key={c}><button aria-pressed={cat === c} onClick={() => onFilters({ cat: c })}>{c}</button></li>)}
        </ul>
      </Group>
      <Group label="Price">
        <div className="dual">
          <div className="dual-track"><span className="dual-fill" style={{ left: `${(lo / bound) * 100}%`, right: `${100 - (maxP / bound) * 100}%` }} /></div>
          <input type="range" min={0} max={bound} step={1} value={lo} aria-label="Lowest price"
            onChange={e => onFilters({ minP: Math.min(Number(e.target.value), maxP) })} />
          <input type="range" min={0} max={bound} step={1} value={maxP} aria-label="Highest price"
            onChange={e => { const v = Math.max(Number(e.target.value), lo); onFilters({ maxP: v >= bound ? null : v }); }} />
        </div>
        <p className="range-label">${lo} to ${maxP}{filters.maxP == null ? '+' : ''}</p>
      </Group>
      <Group label="Condition">
        <ul className="plain" aria-label="Condition">
          {CONDITION_OPTIONS.map(c => <li key={c}><button aria-pressed={cond === c} onClick={() => onFilters({ cond: c })}>{c}</button></li>)}
        </ul>
      </Group>
      <label className="check"><input type="checkbox" checked={showSold} onChange={e => onFilters({ showSold: e.target.checked })} /> Show sold items</label>

      <div className="push">
        <Group label="Top sellers">
          {sellers.length === 0
            ? <p className="empty-note">Be the first on the list. <button className="link" onClick={onPost}>Post an item</button> and you will show up here.</p>
            : <div className="rows">{sellers.map((s, i) => (
                <button key={s.id} className="row" onClick={() => onShop(s.id)}>
                  <span className="n">{i + 1}</span><span className="grow">{s.name}</span><span className="m">{s.active} active</span>
                </button>))}</div>}
        </Group>
        <Group label="Just offered">
          {offered.length === 0
            ? <p className="empty-note">No offers yet. Be the first to make one.</p>
            : <div className="rows">{offered.map(l => (
                <button key={l.id} className="row" onClick={() => onOpen(l.id)}>
                  <span className="grow">{l.title}</span><span className="strong">{money(l.top_offer)}</span>
                </button>))}</div>}
        </Group>
      </div>
    </div>
  );
}
