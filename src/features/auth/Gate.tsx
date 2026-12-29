import { api } from '../../api';

const STEPS = [
  { n: '01', t: 'Post it', d: 'Add photos, a price and a pickup spot.' },
  { n: '02', t: 'Browse and offer', d: 'Pay the asking price or send an offer.' },
  { n: '03', t: 'Meet on campus', d: 'Hand it over and mark it sold.' },
];

export default function Gate({ error, onError }: { error: string; onError: (msg: string) => void }) {
  async function signIn() {
    onError('');
    try { await api.signIn(); } catch (e) { onError('Sign-in failed: ' + (e as Error).message); }
  }
  return (
    <section className="gate">
      <div className="gate-intro">
        <span className="logo"><img src="/icons/squirl-logo.png" alt="squirl" /></span>
        <div>
          <p className="eyebrow">DePauw's campus thrift marketplace</p>
          <h1>Sell quick in real life.</h1>
          <p className="lead">Sell what you can't carry. Find what you need. On campus.</p>
        </div>
        <div className="steps">
          <p className="eyebrow" style={{ marginBottom: 8 }}>How it works</p>
          {STEPS.map(s => <div className="step" key={s.n}><span>{s.n}</span><div><b>{s.t}</b><p>{s.d}</p></div></div>)}
        </div>
      </div>
      <div className="gate-panel">
        <div className="gate-box">
          <h2>Sign up or log in</h2>
          <button className="btn form full" onClick={signIn}>Continue with your DePauw Google account</button>
          <div className="err" role="alert">{error}</div>
          <p className="fine">@depauw.edu accounts only. Pay the seller directly. <a href="privacy.html">Privacy</a></p>
        </div>
      </div>
    </section>
  );
}
