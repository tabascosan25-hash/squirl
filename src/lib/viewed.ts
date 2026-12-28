const KEY = 'squirl.viewed';
const MAX = 8;

/** Ids of recently opened items, newest first. Stored only on this device. */
export function readViewed(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v.map(String).slice(0, MAX) : [];
  } catch { return []; }
}

export function rememberViewed(id: string): string[] {
  const next = [id, ...readViewed().filter(v => v !== id)].slice(0, MAX);
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage may be blocked */ }
  return next;
}
