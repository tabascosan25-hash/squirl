import type { Listing } from '../../api';

export interface SellerStat { id: string; name: string; active: number }

/** Sellers ranked by items currently for sale. There is no review data yet, so it is not part of the ranking. */
export function topSellers(listings: Listing[], limit = 4): SellerStat[] {
  const by = new Map<string, SellerStat>();
  for (const l of listings) {
    if (l.status !== 'Available') continue;
    const s = by.get(l.seller_id) ?? { id: l.seller_id, name: l.seller_name, active: 0 };
    s.active++;
    by.set(l.seller_id, s);
  }
  return [...by.values()].sort((a, b) => b.active - a.active || a.name.localeCompare(b.name)).slice(0, limit);
}

/** Available items that already have an offer, newest listing first. */
export function justOffered(listings: Listing[], limit = 4): Listing[] {
  return listings
    .filter(l => l.status === 'Available' && l.top_offer >= 0)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, limit);
}
