import { useEffect, useState, type FormEvent } from 'react';
import { api, type NotifyPrefs } from '../../api';
import Sheet from '../../components/Sheet';
import { setUnit, useUnit } from '../../lib/units';

interface Props { onClose: () => void; toast: (msg: string) => void }

/** Choose how to hear about new chat messages and offers. Delivery runs on the server. */
export default function NotifySettings({ onClose, toast }: Props) {
  const unit = useUnit();
  const [p, setP] = useState<NotifyPrefs | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { api.notifyPrefs().then(setP).catch(() => { toast('Could not load your settings'); onClose(); }); }, [toast, onClose]);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!p) return;
    if (p.email && !/^\S+@\S+\.\S+$/.test(p.email_address.trim())) return setError('Enter a valid email address, for example you@example.com.');
    if (p.sms && p.phone.replace(/\D/g, '').length < 10) return setError('Enter a phone number with at least 10 digits.');
    setError(''); setBusy(true);
    try { await api.saveNotifyPrefs({ ...p, email_address: p.email_address.trim(), phone: p.phone.trim() }); toast('Settings saved'); onClose(); }
    catch (err) { setError('Could not save: ' + (err as Error).message); }
    finally { setBusy(false); }
  }

  const set = (patch: Partial<NotifyPrefs>) => setP(v => (v ? { ...v, ...patch } : v));
  return (
    <Sheet title="Settings" headId="notifyHead" onClose={onClose}>
      {!p ? <p className="help">Loading</p> : (
        <form noValidate onSubmit={save}>
          <fieldset className="field checks"><legend>Units</legend>
            <label className="check"><input type="radio" name="unit" checked={unit === 'in'} onChange={() => setUnit('in')} /> Inches</label>
            <label className="check"><input type="radio" name="unit" checked={unit === 'cm'} onChange={() => setUnit('cm')} /> Centimeters</label>
          </fieldset>
          <p className="eyebrow" style={{ marginTop: 16 }}>Notify me</p>
          <label className="check"><input type="checkbox" checked disabled /> In the app</label>
          <label className="check"><input type="checkbox" checked={p.push} onChange={e => set({ push: e.target.checked })} /> Push alert</label>
          <label className="check"><input type="checkbox" checked={p.email} onChange={e => set({ email: e.target.checked })} /> Email</label>
          {p.email && <div className="field"><label htmlFor="nEmail">Email address</label><input id="nEmail" type="text" inputMode="email" autoComplete="email" value={p.email_address} onChange={e => set({ email_address: e.target.value })} /></div>}
          <label className="check"><input type="checkbox" checked={p.sms} onChange={e => set({ sms: e.target.checked })} /> Text message</label>
          {p.sms && <div className="field"><label htmlFor="nPhone">Phone number</label><input id="nPhone" type="text" inputMode="tel" autoComplete="tel" value={p.phone} onChange={e => set({ phone: e.target.value })} /></div>}
          {error && <div className="err" role="alert">{error}</div>}
          <button className="btn form full" type="submit" disabled={busy} style={{ marginTop: 16 }}>{busy ? 'Saving' : 'Save settings'}</button>
        </form>
      )}
    </Sheet>
  );
}
