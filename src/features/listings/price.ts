import type { Listing } from '../../api';
import { money } from '../../lib/format';

export const priceLabel = (l: Listing) => money(l.price) ?? 'Make an offer';
export const priceSub = (l: Listing) =>
  l.price == null ? 'No asking price — send your best offer' : Number(l.price) === 0 ? 'Free — ask for it in the comments' : 'Asking price · offers welcome';
