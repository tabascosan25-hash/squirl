import { useSyncExternalStore } from 'react';

export type Unit = 'in' | 'cm';
const KEY = 'squirl.unit';
const EVT = 'squirl-unit';

export const getUnit = (): Unit => { try { return localStorage.getItem(KEY) === 'cm' ? 'cm' : 'in'; } catch { return 'in'; } };
export function setUnit(u: Unit) {
  try { localStorage.setItem(KEY, u); } catch { /* storage may be blocked */ }
  window.dispatchEvent(new Event(EVT));
}
export function useUnit(): Unit {
  return useSyncExternalStore(cb => { window.addEventListener(EVT, cb); return () => window.removeEventListener(EVT, cb); }, getUnit);
}

const round = (n: number) => String(Math.round(n * 10) / 10);
/** Sizes are stored in inches. */
export const showLength = (inches: string | undefined, u: Unit) => {
  const n = Number(inches);
  return inches && n >= 0 && !isNaN(n) ? round(u === 'cm' ? n * 2.54 : n) : '';
};
export const storeLength = (typed: string, u: Unit) => {
  const n = Number(typed);
  return typed.trim() && n >= 0 && !isNaN(n) ? round(u === 'cm' ? n / 2.54 : n) : '';
};
