import { useState } from 'react';
import { api, type Listing, type User } from '../../api';
import Sheet from '../../components/Sheet';
import { money } from '../../lib/format';
import { userName } from '../../lib/user';
import { priceLabel } from '../listings/price';

interface Props {
  ids: string[];
  listings: Listing[];
  user: User;
  onRemove: (id: string) => void;
  onSent: (sent: string[]) => void;
  onClose: () => void;
  toast: (msg: string) => void;
}

/** Check out sends each seller one private message with the items you want. Nothing is paid in the app. */
export default function Cart({ ids, listings, user, onRemove, onSent, onClose, toast }: Props) {
  const [busy, setBusy] = useState(false);
  const lines = ids.map(id => ({ id, l: listings.find(x => String(x.id) === id) }));
  const buyable = (l?: Listing) => !!l && l.status === 'Available' && l.seller_id !== user.id;
  const ready = lines.filter(x => buyable(x.l)).map(x => x.l!);
  const total = ready.reduce((n, l) => n + (l.price == null ? 0 : Number(l.price)), 0);
  const bySeller = new Map<string, Listing[]>();
  for (const l of ready) bySeller.set(l.seller_id, [...(bySeller.get(l.seller_id) ?? []), l]);

  async function checkout() {
    setBusy(true);
    const sent: string[] = [];
    try {
      for (const [sellerId, items] of bySeller) {
        const sub = items.reduce((n, l) => n + (l.price == null ? 0 : Number(l.price)), 0);
        const list = items.map(l => `${l.title} (${priceLabel(l)})`).join(', ');
        await api.sendChat({
          listing_id: String(items[0].id), recipient_id: sellerId, sender_name: userName(user),
          body: `I'd like to buy: ${list}.${sub ? ` Total ${money(sub)}.` : ''} When can I pick up?`,
        });
        sent.push(...items.map(l => String(l.id)));
      }
      toast('Requests sent');
      onSent(sent);
    } catch (err) {
      if (sent.length) onSent(sent);
      toast('Could not send: ' + (err as Error).message);
    } finally { setBusy(false); }
  }

  return (
    <Sheet title="Cart" headId="cartHead" onClose={onClose}>
      {lines.length === 0 ? <p className="empty">Your cart is empty.</p> : (
        <>
          {[...bySeller.entries()].map(([sellerId, items]) => (
            <div className="section-gap" key={sellerId} style={{ marginBottom: 24 }}>
              <p className="eyebrow">{items[0].seller_name}</p>
              <div className="rows">
                {items.map(l => (
                  <div className="row" key={l.id} style={{ alignItems: 'center' }}>
                    <span className="grow">{l.title}</span>
                    <span className="strong">{priceLabel(l)}</span>
                    <button className="link" aria-label={`Remove ${l.title}`} onClick={() => onRemove(String(l.id))}>Remove</button>
                  </div>
                ))}
              </div>
            </div>
          ))}
          {lines.filter(x => !buyable(x.l)).map(x => (
            <div className="row" key={x.id} style={{ alignItems: 'center', marginBottom: 8 }}>
              <span className="grow m">{x.l ? x.l.title : 'Item removed'}: unavailable</span>
              <button className="link" onClick={() => onRemove(x.id)}>Remove</button>
            </div>
          ))}
          <div className="cart-total"><span>Total</span><b>{money(total) ?? '$0'}</b></div>
          <button className="btn form full" disabled={busy || ready.length === 0} onClick={checkout}>{busy ? 'Sending' : 'Check out'}</button>
        </>
      )}
    </Sheet>
  );
}
