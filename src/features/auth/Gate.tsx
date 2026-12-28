import { api } from '../../api';

const STEPS = [
  { n: '01', t: 'Post it', d: 'Photograph what you are leaving behind, add a price and a pickup spot.' },
  { n: '02', t: 'Browse and offer', d: 'Scroll recent listings. Pay the asking price or send an offer before the deadline.' },
  { n: '03', t: 'Meet on campus', d: 'Agree a time, hand it over, and mark it sold. Squirl does not handle payments.' },
];

export default function Gate({ error, onError }: { error: string; onError: (msg: string) => void }) {
  async function signIn() {
    onError('');
    try { await api.signIn(); } catch (e) { onError('Sign-in failed: ' + (e as Error).message); }
  }
  return (
    <section className="gate">
      <div className="gate-intro">
        <span className="logo">squirl</span>
        <div>
          <p className="eyebrow">DePauw's campus thrift marketplace</p>
          <h1>Sell quick in real life.</h1>
          <p className="lead">Squirl is where DePauw students sell what they cannot carry and find what they need, from people on the same campus.</p>
        </div>
        <div className="steps">
          <p className="eyebrow" style={{ marginBottom: 8 }}>How it works</p>
          {STEPS.map(s => <div className="step" key={s.n}><span>{s.n}</span><div><b>{s.t}</b><p>{s.d}</p></div></div>)}
        </div>
      </div>
      <div className="gate-panel">
        <div className="gate-box">
          <h2>Sign up or log in</h2>
          <p>One step for both. Use your DePauw Google account and we will create your account the first time.</p>
          <button className="btn form full" onClick={signIn}>Continue with your DePauw Google account</button>
          <div className="err" role="alert">{error}</div>
          <p className="fine">Only @depauw.edu accounts can see listings. Buyers and sellers meet up and pay each other directly. <a href="privacy.html">Privacy</a></p>
        </div>
      </div>
    </section>
  );
}
