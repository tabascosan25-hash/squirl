import { useRef, useState, type FormEvent } from 'react';
import { api, type Listing, type User } from '../../api';
import { lastContact, saveContact } from '../../lib/contact';
import { money } from '../../lib/format';
import { userName } from '../../lib/user';

interface Props {
  listing: Listing;
  user: User;
  onSent: () => Promise<void>;
  toast: (msg: string) => void;
}

export default function Composer({ listing, user, onSent, toast }: Props) {
  const mine = listing.seller_id === user.id;
  const [text, setText] = useState('');
  const [offerText, setOfferText] = useState('');
  const [contact, setContact] = useState(lastContact);
  const [sending, setSending] = useState(false);
  const contactRef = useRef<HTMLInputElement>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const body = text.trim();
    const offer = mine || offerText === '' ? null : Number(offerText);
    if (!body && offer == null) return;
    if (offer != null && (isNaN(offer) || offer < 0)) return toast('Offer must be a positive number');
    if (!mine && !contact.trim()) {
      contactRef.current?.focus();
      return toast('Add the best way for the seller to reach you');
    }
    setSending(true);
    try {
      await api.addComment({
        listing_id: listing.id, user_name: userName(user), body: body || `Offering ${money(offer)}`,
        offer, contact: mine ? null : contact.trim(),
      });
      if (!mine) saveContact(contact.trim());
      setText('');
      setOfferText('');
      await onSent();
    } catch (err) {
      toast('Could not send: ' + (err as Error).message);
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="composer" onSubmit={submit} noValidate>
      <div className="row">
        <textarea maxLength={500} rows={1} placeholder={mine ? 'Reply…' : 'Ask or comment…'} value={text} onChange={e => setText(e.target.value)} />
        {!mine && <input className="offer-in" type="number" min="0" step="1" inputMode="decimal" placeholder="$ offer" value={offerText} onChange={e => setOfferText(e.target.value)} />}
        <button className="btn" type="submit" disabled={sending}>Send</button>
      </div>
      {!mine && <input ref={contactRef} className="contact-in" type="text" maxLength={100} placeholder="Best way to reach you (IG, phone, email) — only the seller sees this" value={contact} onChange={e => setContact(e.target.value)} />}
      <div className="hint">{mine ? 'Everyone on Squirl can see comments.' : 'Comments are public to DePauw. Add a $ amount to make an offer — the highest one shows on the listing. Your contact info is only shown to the seller.'}</div>
    </form>
  );
}
