import { useCallback, useState } from 'react';

const KEY = 'squirl.saved';

function read(): string[] {
  try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.map(String) : []; } catch { return []; }
}

/** Hearted listing ids. Stored only on this device. */
export function useSaved() {
  const [ids, setIds] = useState(read);
  const toggle = useCallback((id: string) => {
    const cur = read();
    const next = cur.includes(String(id)) ? cur.filter(x => x !== String(id)) : [String(id), ...cur];
    setIds(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage may be blocked */ }
  }, []);
  return { ids, toggle };
}
