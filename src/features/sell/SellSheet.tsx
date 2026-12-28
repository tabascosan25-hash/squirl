import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { api, type Listing, type ListingInput, type User } from '../../api';
import Icon from '../../components/Icon';
import Sheet from '../../components/Sheet';
import { defaultDeadline, toLocalInput } from '../../lib/deadline';
import { userName } from '../../lib/user';
import { CATEGORIES } from '../listings/categories';
import { shrink, type Picked } from './photos';

interface Props {
  listing: Listing | null; // null = new listing
  category: string;
  user: User;
  onClose: () => void;
  onSaved: (isNew: boolean) => Promise<void>;
  toast: (msg: string) => void;
  /** Lets the parent ask to close (Escape) through the same discard check. */
  closeRef: { current: (() => void) | null };
}

export default function SellSheet({ listing, category, user, onClose, onSaved, toast, closeRef }: Props) {
  const [initial] = useState(() => ({
    title: listing?.title ?? '',
    price: listing?.price == null ? '' : String(Number(listing.price)),
    condition: listing?.condition || 'Good',
    deadline: toLocalInput(listing?.offer_deadline ? new Date(listing.offer_deadline) : defaultDeadline()),
    category: listing ? listing.category : CATEGORIES.includes(category) ? category : '',
    description: listing?.description ?? '',
    contact: listing?.contact ?? '',
  }));
  const [initialPhotos] = useState<Picked[]>(() =>
    (listing?.photos ?? []).map(path => ({ path, url: api.thumbUrl(path), full: api.photoUrl(path) })));
  const [form, setForm] = useState(initial);
  const [picked, setPicked] = useState(initialPhotos);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);

  const bind = (key: keyof typeof initial) => ({
    value: form[key],
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const value = e.target.value;
      setForm(f => ({ ...f, [key]: value }));
    },
  });

  function requestClose() {
    const dirty = JSON.stringify(form) !== JSON.stringify(initial) || picked.length !== initialPhotos.length || picked.some((p, i) => p !== initialPhotos[i]);
    if (!dirty || confirm('Discard what you typed?')) onClose();
  }
  closeRef.current = requestClose;

  async function addFiles(e: ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const files = [...(input.files ?? [])].slice(0, 5 - picked.length);
    input.value = '';
    for (const file of files) {
      try {
        const blob = await shrink(file), thumb = await shrink(file, 400, 0.7);
        setPicked(p => (p.length < 5 ? [...p, { blob, thumb, url: URL.createObjectURL(thumb) }] : p));
      } catch {
        toast('Could not read one of the photos');
      }
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const title = form.title.trim();
    const deadline = form.deadline ? new Date(form.deadline) : null;
    const problem = !title ? 'Add a title.'
      : !form.category ? 'Choose a category.'
      : form.price !== '' && Number(form.price) < 0 ? 'Price can’t be negative.'
      : !deadline || isNaN(deadline.getTime()) ? 'Set a best offer deadline.'
      : !listing && deadline <= new Date() ? 'The deadline needs to be in the future.' : '';
    setError(problem);
    if (problem || !deadline) return;

    setBusy(picked.some(p => p.blob) ? 'Uploading photos' : 'Saving');
    try {
      const photos: string[] = [];
      for (const p of picked) photos.push(p.path || await api.upload(user.id, p.blob!, p.thumb));
      const row: ListingInput = {
        title, price: form.price === '' ? null : Number(form.price), obo: true, offer_deadline: deadline.toISOString(),
        category: form.category, condition: form.condition, description: form.description.trim(), contact: form.contact.trim(), photos,
      };
      if (listing) {
        await api.updateListing(listing.id, row);
        try { await api.removePhotos((listing.photos ?? []).filter(p => !photos.includes(p))); } catch {}
      } else {
        await api.createListing({ seller_name: userName(user), ...row });
      }
      await onSaved(!listing);
    } catch (err) {
      setError((listing ? 'Could not save: ' : 'Could not post: ') + (err as Error).message);
    } finally {
      setBusy('');
    }
  }

  return (
    <Sheet title={listing ? 'Edit listing' : 'List an item'} headId="sellHead" onClose={requestClose}>
      <form noValidate onSubmit={submit}>
        <div className="field">
          <label>Photos <span className="help">— up to 5. The first one is the cover.</span></label>
          <div className="photos">
            {[0, 1, 2, 3, 4].map(i => {
              const p = picked[i];
              return p ? (
                <div className="ph" key={p.url}>
                  <img src={p.url} alt="" onError={e => { if (p.full && e.currentTarget.getAttribute('src') !== p.full) e.currentTarget.src = p.full; }} />
                  {i === 0 && <span className="first">Cover</span>}
                  <button type="button" className="rm" aria-label="Remove photo" onClick={() => setPicked(all => all.filter(x => x !== p))}><Icon name="close" size={12} /></button>
                </div>
              ) : (
                <button type="button" className="ph" key={i} aria-label="Add photo" disabled={i !== picked.length} onClick={() => fileInput.current?.click()}>{i === picked.length && <Icon name="plus" size={20} />}</button>
              );
            })}
          </div>
          <input type="file" ref={fileInput} accept="image/*" multiple className="hidden" onChange={addFiles} />
          <div className="help" style={{ marginTop: 6 }}>Please keep faces, names and room numbers out of photos.</div>
        </div>
        <div className="field"><label htmlFor="fTitle">Title</label><input type="text" id="fTitle" maxLength={80} placeholder="e.g. Mini fridge (3.2 cu ft)" {...bind('title')} /></div>
        <div className="two">
          <div className="field"><label htmlFor="fPrice">Asking price ($)</label><input type="number" id="fPrice" min="0" step="1" inputMode="decimal" placeholder="Empty = offers only" {...bind('price')} /></div>
          <div className="field"><label htmlFor="fCond">Condition</label>
            <select id="fCond" {...bind('condition')}>{['New', 'Like new', 'Good', 'Fair'].map(c => <option key={c}>{c}</option>)}</select></div>
        </div>
        <div className="help" style={{ margin: '-8px 0 16px' }}>Buyers can offer above or below your asking price. 0 = free.</div>
        <div className="field"><label htmlFor="fDeadline">Best offer deadline <span className="help">— offers after this are marked late. You can extend it anytime.</span></label>
          <input type="datetime-local" id="fDeadline" {...bind('deadline')} /></div>
        <div className="field"><label htmlFor="fCat">Category</label>
          <select id="fCat" {...bind('category')}>
            <option value="">Choose a category</option>
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
          <div className="help" style={{ marginTop: 6 }}>Plugs in (fridge, microwave, lamp, fan) → Electronics &amp; Appliances · Dishes, pots, utensils → Kitchen &amp; Dining · Baskets, drawers, organizers → Furniture &amp; Storage</div></div>
        <div className="field"><label htmlFor="fDesc">Description <span className="help">— size, brand, pickup spot &amp; timing</span></label><textarea id="fDesc" maxLength={1500} {...bind('description')} /></div>
        <div className="field"><label htmlFor="fContact">Contact <span className="help">— optional, e.g. IG handle. Buyers can also just comment.</span></label><input type="text" id="fContact" maxLength={100} placeholder="@your_ig" {...bind('contact')} /></div>
        {error && <div className="err">{error}</div>}
        <button className="btn form full" type="submit" disabled={!!busy}>{busy || (listing ? 'Save changes' : 'Post listing')}</button>
      </form>
    </Sheet>
  );
}
