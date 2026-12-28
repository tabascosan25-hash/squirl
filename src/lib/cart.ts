import { useCallback, useState } from 'react';

const KEY = 'squirl.cart';

function read(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v.map(String) : [];
  } catch { return []; }
}

/** Listing ids in the cart. Stored only on this device. */
export function useCart() {
  const [ids, setIds] = useState(read);
  const save = useCallback((next: string[]) => {
    setIds(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage may be blocked */ }
  }, []);
  const add = useCallback((id: string) => save([...new Set([...read(), String(id)])]), [save]);
  const remove = useCallback((id: string) => save(read().filter(x => x !== String(id))), [save]);
  const clear = useCallback(() => save([]), [save]);
  return { ids, add, remove, clear };
}
