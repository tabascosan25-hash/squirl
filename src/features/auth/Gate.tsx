import { api } from '../../api';

export default function Gate({ error, onError }: { error: string; onError: (msg: string) => void }) {
  async function signIn() {
    onError('');
    try { await api.signIn(); } catch (e) { onError('Sign-in failed: ' + (e as Error).message); }
  }
  return (
    <section className="gate">
      <div className="gate-box">
        <div className="big">🐿️</div>
        <h1>Squirl</h1>
        <p className="acro" aria-label="Sell Quick In Real Life"><b>S</b>ell <b>Qu</b>ick <b>I</b>n <b>R</b>eal <b>L</b>ife</p>
        <p>DePauw's campus thrift store. Buy, sell, and give away dorm stuff — without leaving campus.</p>
        <button className="gbtn" onClick={signIn}>
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
          Sign in with your DePauw Google account
        </button>
        <div className="err">{error}</div>
        <p className="fine">Only @depauw.edu accounts can see listings. Squirl doesn't handle payments — buyers and sellers meet up and pay each other directly (Venmo, Zelle, cash). <a href="privacy.html">Privacy</a></p>
      </div>
    </section>
  );
}
