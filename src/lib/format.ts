export const money = (n: number | null | undefined) =>
  n == null ? null : Number(n) === 0 ? 'Free' : '$' + Number(n).toLocaleString(undefined, { maximumFractionDigits: 2 });

export function ago(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + 'm ago';
  if (s < 86400) return Math.floor(s / 3600) + 'h ago';
  if (s < 86400 * 30) return Math.floor(s / 86400) + 'd ago';
  return new Date(iso).toLocaleDateString();
}

export const initials = (n: string | undefined) =>
  ((n || '').replace(/[^\p{L}\s]/gu, '').trim().split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join('') || '?').toUpperCase();
