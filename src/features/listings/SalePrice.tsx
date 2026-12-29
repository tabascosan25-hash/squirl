import type { Listing } from '../../api';
import { money } from '../../lib/format';
import { priceLabel } from './price';

/** Current price. When the seller gave a higher earlier price, it shows struck through and the new one in red. */
export default function Price({ l }: { l: Listing }) {
  const was = Number(l.details?.was_price);
  if (l.price != null && Number(l.price) >= 0 && was > Number(l.price)) {
    return <><span className="sale">{priceLabel(l)}</span> <s className="was">{money(was)}</s></>;
  }
  return <>{priceLabel(l)}</>;
}
