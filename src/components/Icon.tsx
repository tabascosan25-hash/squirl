const PATHS: Record<string, string> = {
  search: 'M7 12.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM11 11l4 4',
  bell: 'M3.5 11.5h9l-1.2-1.8V6.5a3.3 3.3 0 0 0-6.6 0v3.2zM6.5 13.5a1.5 1.5 0 0 0 3 0',
  close: 'M3 3l10 10M13 3L3 13',
  back: 'M10 3L5 8l5 5',
  plus: 'M8 2v12M2 8h12',
  clock: 'M8 14.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM8 4.5V8l2.5 1.5',
  chat: 'M2 3h12v8H7l-3 3v-3H2z',
  tag: 'M2 2h6l6 6-6 6-6-6z',
  menu: 'M2 4h12M2 8h12M2 12h12',
  user: 'M8 7.5a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6zM2.5 14.5c0-3 2.4-4.6 5.5-4.6s5.5 1.6 5.5 4.6',
  down: 'M8 3v10M4 9l4 4 4-4',
  heart: 'M8 14S2 10.2 2 6.2A3.2 3.2 0 0 1 8 4.8 3.2 3.2 0 0 1 14 6.2C14 10.2 8 14 8 14z',
  up: 'M8 13V3M4 7l4-4 4 4',
  box: 'M2.5 5L8 2l5.5 3v6L8 14l-5.5-3zM2.5 5L8 8l5.5-3M8 8v6',
  calendar: 'M2.5 3.5h11v10h-11zM2.5 6.5h11M5.5 2v3M10.5 2v3',
  flag: 'M3.5 14V2.5h8l-1.5 3 1.5 3h-8',
  cart: 'M1.5 2.5h2l1.5 8h7.5l1.5-6.5H4M6 13.5h1M11 13.5h1',
  off: 'M2 2l12 12M3.5 11.5h9l-1.2-1.8V6.5',
};

/** 1px stroke line icons. Decorative unless a label is given. */
export default function Icon({ name, size = 16, label }: { name: keyof typeof PATHS | string; size?: number; label?: string }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1"
      strokeLinecap="square" strokeLinejoin="miter" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <path d={PATHS[name] ?? PATHS.box} />
    </svg>
  );
}
