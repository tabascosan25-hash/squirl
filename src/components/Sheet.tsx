import type { ReactNode, Ref } from 'react';

interface Props {
  title: string;
  headId: string;
  hidden?: boolean;
  onClose: () => void;
  sheetRef?: Ref<HTMLDivElement>;
  children: ReactNode;
}

export default function Sheet({ title, headId, hidden, onClose, sheetRef, children }: Props) {
  return (
    <div className={hidden ? 'overlay hidden' : 'overlay'} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby={headId} ref={sheetRef}>
        <div className="sheet-head">
          <h2 id={headId}>{title}</h2>
          <button className="x" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}
