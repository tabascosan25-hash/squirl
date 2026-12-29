import { useCallback, useState } from 'react';
import type { ItemDetails } from '../api';

const KEY = 'squirl.drafts';

export interface Draft {
  id: string;
  savedAt: string;
  form: { title: string; price: string; condition: string; deadline: string; category: string; description: string; contact: string };
  details: ItemDetails;
}

function read(): Draft[] {
  try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}
function write(list: Draft[]) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* storage may be blocked */ } }

/** Unfinished posts. Stored only on this device. Photos are not kept. */
export function useDrafts() {
  const [drafts, setDrafts] = useState(read);
  const save = useCallback((d: Draft) => { const next = [d, ...read().filter(x => x.id !== d.id)]; write(next); setDrafts(next); }, []);
  const remove = useCallback((id: string) => { const next = read().filter(x => x.id !== id); write(next); setDrafts(next); }, []);
  return { drafts, save, remove };
}
