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

const QUICK = ['Is this still available?', 'Can I pick up Saturday?', 'Would you take less?'];

/** Buyers get an offer box and a message box; the seller gets a reply box. Everything goes through api.addComment. */
export default function Composer({ listing, user, onSent, toast }: Props) {
  const mine = listing.seller_id === user.id;
  const asking = listing.price == null ? null : Number(listing.price);
  const [text, setText] = useState('');
  const [offerText, setOfferText] = useState('');
  const [note, setNote] = useState('');
  const [contact, setContact] = useState(lastContact);
  const [sending, setSending] = useState(false);
  const [msgOpen, setMsgOpen] = useState(false);
  const contactRef = useRef<HTMLInputElement>(null);

  async function send(body: string, offer: number | null) {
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
      await onSent();
      return true;
    } catch (err) {
      toast('Could not send: ' + (err as Error).message);
    } finally {
      setSending(false);
    }
  }

  async function submitOffer(e: FormEvent) {
    e.preventDefault();
    const offer = Number(offerText);
    if (offerText === '' || isNaN(offer) || offer < 0) return toast('Enter your offer as a number, for example 40');
    if (await send(note.trim(), offer)) { setOfferText(''); setNote(''); }
  }

  async function submitMessage(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    if (await send(text.trim(), null)) setText('');
  }

  if (mine) {
    return (
      <form className="composer" onSubmit={submitMessage} noValidate>
        <label className="label" htmlFor="reply">Reply to buyers</label>
        <textarea id="reply" className="input" maxLength={500} rows={2} value={text} onChange={e => setText(e.target.value)} />
        <button className="btn outline form" type="submit" disabled={sending}>Send reply</button>
        <p className="help">Everyone on Squirl can see comments.</p>
      </form>
    );
  }

  const pct = (f: number) => asking != null && setOfferText(String(Math.round(asking * f)));
  return (
    <div className="composer">
      <div className="field" style={{ margin: 0 }}>
        <label htmlFor="contact">How can the seller reach you?</label>
        <input id="contact" ref={contactRef} type="text" maxLength={100} placeholder="IG, phone or email" value={contact} onChange={e => setContact(e.target.value)} />
        <p className="help" style={{ marginTop: 6 }}>Only the seller sees this.</p>
      </div>
      <form className="box" onSubmit={submitOffer} noValidate>
        <label className="eyebrow" htmlFor="offer">Your offer</label>
        <div className="amount"><span>$</span><input id="offer" type="number" min="0" step="1" inputMode="decimal" value={offerText} onChange={e => setOfferText(e.target.value)} /></div>
        {asking != null && asking > 0 && (
          <div className="pcts">
            {[[0.9, '10% off'], [0.8, '20% off'], [0.7, '30% off']].map(([f, label]) =>
              <button key={label} type="button" className="btn quiet" onClick={() => pct(f as number)}>{label}</button>)}
          </div>
        )}
        <label className="label" htmlFor="note" style={{ margin: 0 }}>Note to the seller (optional)</label>
        <input id="note" className="input" type="text" maxLength={200} value={note} onChange={e => setNote(e.target.value)} />
        <button className="btn offer form" type="submit" disabled={sending}>Send offer</button>
        <p className="help">The highest offer shows on the listing. Offers are public to DePauw.</p>
      </form>
      <button className="btn outline form" aria-expanded={msgOpen} onClick={() => setMsgOpen(o => !o)}>Message {listing.seller_name}</button>
      {msgOpen && (
        <form className="box soft" onSubmit={submitMessage} noValidate>
          <div className="chips">{QUICK.map(t => <button key={t} type="button" className="chip" style={{ fontSize: 13 }} onClick={() => setText(t)}>{t}</button>)}</div>
          <label className="label" htmlFor="msg" style={{ margin: 0 }}>Message</label>
          <textarea id="msg" className="input" rows={3} maxLength={500} placeholder="Write a message" value={text} onChange={e => setText(e.target.value)} />
          <button className="btn outline form" type="submit" disabled={sending}>Send message</button>
          <p className="help">Messages are comments on this item, so everyone at DePauw can read them.</p>
        </form>
      )}
    </div>
  );
}
