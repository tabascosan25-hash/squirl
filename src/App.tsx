import { useEffect, useState } from 'react';
import { api, type User } from './api';
import { DEMO, SCHOOL_DOMAIN } from './config';
import { isSchool } from './lib/user';
import Gate from './features/auth/Gate';
import Market from './Market';

export default function App() {
  const [user, setUser] = useState<User | null | undefined>(undefined); // undefined = still loading
  const [gateError, setGateError] = useState('');

  useEffect(() => {
    let active = true;
    const apply = (session: { user: User } | null) => {
      if (!active) return;
      if (session && !isSchool(session.user)) {
        setGateError(`Please sign in with your @${SCHOOL_DOMAIN} account. (${session.user.email} isn't a DePauw account.)`);
        void api.signOut();
        setUser(null);
        return;
      }
      // Supabase reports the same session more than once; keep the same object.
      setUser(prev => (session && prev?.id === session.user.id ? prev : session?.user ?? null));
    };
    const unsubscribe = api.onAuth(apply);
    api.session().then(apply);
    return () => { active = false; unsubscribe(); };
  }, []);

  return (
    <>
      {DEMO && <div className="demo-banner">Demo mode — not connected to the database. Nothing here is saved.</div>}
      {user === null && <Gate error={gateError} onError={setGateError} />}
      {user && <Market key={user.id} user={user} />}
    </>
  );
}
