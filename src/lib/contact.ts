// The last contact info the buyer typed. Never filled from their account email.
export function lastContact() { try { return localStorage.getItem('squirl_contact') || ''; } catch { return ''; } }
export function saveContact(v: string) { try { localStorage.setItem('squirl_contact', v); } catch {} }
