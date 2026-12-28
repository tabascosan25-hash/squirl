import type { Listing } from '../../api';
import { money } from '../../lib/format';

export const priceLabel = (l: Listing) => money(l.price) ?? 'Make an offer';
