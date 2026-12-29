import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { api, type ItemDetails, type Listing, type ListingInput, type User } from '../../api';
import Icon from '../../components/Icon';
import Sheet from '../../components/Sheet';
import { defaultDeadline, toLocalInput } from '../../lib/deadline';
import type { Draft } from '../../lib/drafts';
import { showLength, storeLength, useUnit } from '../../lib/units';
import { userName } from '../../lib/user';
import { CATEGORIES } from '../listings/categories';
import { CLOTHING, CLOTHING_TYPES, GENDERS, STYLES, cleanDetails } from '../listings/details';
import { shrink, type Picked } from './photos';

interface Props {
  listing: Listing | null; // null = new listing
  /** Start a new listing from this one: same category, condition, brand and tags. */
  template?: Listing;
  draft?: Draft;
  onDraft: (d: Draft) => void;
  onDraftDone: (id: string) => void;
  category: string;
  user: User;
  onClose: () => void;
  onSaved: (isNew: boolean) => Promise<void>;
  toast: (msg: string) => void;
  /** Lets the parent ask to close (Escape) through the same discard check. */
  closeRef: { current: (() => void) | null };
}

export default function SellSheet({ listing, template, draft, onDraft, onDraftDone, category, user, onClose, onSaved, toast, closeRef }: Props) {
  const unit = useUnit();
  const [draftId] = useState(() => draft?.id ?? String(Date.now()));
  const [initial] = useState(() => draft ? draft.form : ({
    title: listing?.title ?? '',
    price: listing?.price == null ? '' : String(Number(listing.price)),
    condition: listing?.condition || template?.condition || 'Good',
    deadline: toLocalInput(listing?.offer_deadline ? new Date(listing.offer_deadline) : defaultDeadline()),
    category: listing ? listing.category : template ? template.category : CATEGORIES.includes(category) ? category : '',
    description: listing?.description ?? '',
    contact: listing?.contact ?? '',
  }));
  const [initialPhotos] = useState<Picked[]>(() =>
    (listing?.photos ?? []).map(path => ({ path, url: api.thumbUrl(path), full: api.photoUrl(path) })));
  const [form, setForm] = useState(initial);
  const [initialDetails] = useState<ItemDetails>(() => draft?.details ?? listing?.details ?? (template?.details ? { brand: template.details.brand, gender: template.details.gender, type: template.details.type, style: template.details.style } : {}));
  const [details, setDetails] = useState<ItemDetails>(initialDetails);
  const [wl, setWl] = useState(() => ({ width: showLength(initialDetails.width, unit), length: showLength(initialDetails.length, unit) }));
  const withSizes = (d: ItemDetails): ItemDetails => ({ ...d, width: storeLength(wl.width, unit), length: storeLength(wl.length, unit) });
  const setD = (patch: Partial<ItemDetails>) => setDetails(d => ({ ...d, ...patch }));
  const toggle = (key: 'type' | 'style', v: string) => setD({ [key]: (details[key] ?? []).includes(v) ? (details[key] ?? []).filter(x => x !== v) : [...(details[key] ?? []), v] });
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
    const dirty = JSON.stringify(form) !== JSON.stringify(initial) || JSON.stringify(withSizes(details)) !== JSON.stringify(withSizes(initialDetails)) || picked.length !== initialPhotos.length || picked.some((p, i) => p !== initialPhotos[i]);
    if (!dirty || confirm('Discard what you typed?')) onClose();
  }
  closeRef.current = requestClose;

  function saveDraft() {
    onDraft({ id: draftId, savedAt: new Date().toISOString(), form, details: withSizes(details) });
    toast('Draft saved');
    onClose();
  }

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
      const clean = cleanDetails(form.category === CLOTHING
        ? { ...details, width: undefined, length: undefined }
        : withSizes({ brand: details.brand, was_price: details.was_price, color: details.color }));
      if (clean) row.details = clean;
      else if (listing?.details) row.details = {};
      if (listing) {
        await api.updateListing(listing.id, row);
        try { await api.removePhotos((listing.photos ?? []).filter(p => !photos.includes(p))); } catch {}
      } else {
        await api.createListing({ seller_name: userName(user), ...row });
      }
      onDraftDone(draftId);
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
          <label>Photos</label>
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
        </div>
        <div className="field"><label htmlFor="fTitle">Title</label><input type="text" id="fTitle" maxLength={80} placeholder="e.g. Mini fridge (3.2 cu ft)" {...bind('title')} /></div>
        <div className="two">
          <div className="field"><label htmlFor="fPrice">Asking price ($)</label><input type="number" id="fPrice" min="0" step="1" inputMode="decimal" placeholder="Offers only if empty" {...bind('price')} /></div>
          <div className="field"><label htmlFor="fCond">Condition</label>
            <select id="fCond" {...bind('condition')}>{['New', 'Like new', 'Good', 'Fair'].map(c => <option key={c}>{c}</option>)}</select></div>
        </div>
        <div className="field"><label htmlFor="fDeadline">Best offer deadline</label>
          <input type="datetime-local" id="fDeadline" {...bind('deadline')} /></div>
        <div className="field"><label htmlFor="fCat">Category</label>
          <select id="fCat" {...bind('category')}>
            <option value="">Choose a category</option>
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
</div>
        <div className="two">
          <div className="field"><label htmlFor="fWas">Original price ($)</label><input type="number" id="fWas" min="0" step="1" inputMode="decimal" placeholder="If reduced" value={details.was_price ?? ''} onChange={e => setD({ was_price: e.target.value })} /></div>
          <div className="field"><label htmlFor="fColor">Color</label><input type="text" id="fColor" maxLength={30} value={details.color ?? ''} onChange={e => setD({ color: e.target.value })} /></div>
        </div>
        {form.category !== CLOTHING && (
          <>
            <div className="field"><label htmlFor="fBrand2">Brand</label><input type="text" id="fBrand2" maxLength={60} value={details.brand ?? ''} onChange={e => setD({ brand: e.target.value })} /></div>
            <div className="two">
              <div className="field"><label htmlFor="fW">Width ({unit})</label><input type="text" id="fW" inputMode="decimal" maxLength={8} value={wl.width} onChange={e => setWl(v => ({ ...v, width: e.target.value }))} /></div>
              <div className="field"><label htmlFor="fL">Length ({unit})</label><input type="text" id="fL" inputMode="decimal" maxLength={8} value={wl.length} onChange={e => setWl(v => ({ ...v, length: e.target.value }))} /></div>
            </div>
          </>
        )}
        {form.category === CLOTHING && (
          <>
            <fieldset className="field checks"><legend>For</legend>
              {GENDERS.map(g => <label key={g} className="check"><input type="radio" name="gender" checked={details.gender === g} onChange={() => setD({ gender: g })} /> {g}</label>)}
            </fieldset>
            <fieldset className="field checks"><legend>Type</legend>
              {CLOTHING_TYPES.map(t => <label key={t} className="check"><input type="checkbox" checked={!!details.type?.includes(t)} onChange={() => toggle('type', t)} /> {t}</label>)}
            </fieldset>
            <div className="field"><label htmlFor="fBrand">Brand</label><input type="text" id="fBrand" maxLength={60} value={details.brand ?? ''} onChange={e => setD({ brand: e.target.value })} /></div>
            <div className="two">
              <div className="field"><label htmlFor="fSize">Size</label><input type="text" id="fSize" maxLength={20} placeholder="M, 8, 30x32" disabled={!!details.one_size} value={details.one_size ? '' : details.size ?? ''} onChange={e => setD({ size: e.target.value })} /></div>
              <label className="check" style={{ alignSelf: 'end', minHeight: 44 }}><input type="checkbox" checked={!!details.one_size} onChange={e => setD({ one_size: e.target.checked })} /> One size</label>
            </div>
            <fieldset className="field checks"><legend>Style</legend>
              {STYLES.map(t => <label key={t} className="check"><input type="checkbox" checked={!!details.style?.includes(t)} onChange={() => toggle('style', t)} /> {t}</label>)}
            </fieldset>
          </>
        )}
        <div className="field"><label htmlFor="fDesc">Description</label><textarea id="fDesc" maxLength={1500} {...bind('description')} /></div>
        <div className="field"><label htmlFor="fContact">Contact</label><input type="text" id="fContact" maxLength={100} placeholder="@your_ig" {...bind('contact')} /></div>
        {error && <div className="err">{error}</div>}
        <button className="btn form full" type="submit" disabled={!!busy}>{busy || (listing ? 'Save changes' : 'Post listing')}</button>
        {!listing && <button className="btn outline form full" type="button" disabled={!!busy} onClick={saveDraft}>Save draft</button>}
        {!listing && <p className="help">Drafts stay on this device. Photos aren't kept.</p>}
      </form>
    </Sheet>
  );
}
