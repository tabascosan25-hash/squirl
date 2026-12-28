import { useState } from 'react';
import type { Listing } from '../../api';
import Avatar from '../../components/Avatar';
import Icon from '../../components/Icon';
import Card from '../listings/Card';

interface Props {
  sellerId: string;
  listings: Listing[];
  selectedId: string | null;
  isMe: boolean;
  onOpen: (id: string) => void;
  onBack: () => void;
}

export default function Shop({ sellerId, listings, selectedId, isMe, onOpen, onBack }: Props) {
  const [tab, setTab] = useState<'sale' | 'sold'>('sale');
  const theirs = listings.filter(l => l.seller_id === sellerId);
  const sale = theirs.filter(l => l.status !== 'Sold');
  const sold = theirs.filter(l => l.status === 'Sold');
  const name = theirs[0]?.seller_name ?? 'This seller';
  const shown = tab === 'sale' ? sale : sold;
  return (
    <div>
      <button className="back" onClick={onBack}><Icon name="back" /> Back to browse</button>
      <div className="shop-head">
        <Avatar name={name} solid />
        <div style={{ flex: 1, minWidth: 160 }}>
          <h1>{isMe ? `${name} (you)` : name}</h1>
          <p className="help">Student seller at DePauw</p>
        </div>
        <div className="stats" style={{ minWidth: 220 }}>
          <div><b>{sold.length}</b><span>Sold</span></div>
          <div><b>{sale.length}</b><span>For sale</span></div>
          <div><b>{theirs.length}</b><span>Listed</span></div>
        </div>
      </div>
      <div className="tabs" role="group" aria-label="Shop items">
        <button aria-pressed={tab === 'sale'} onClick={() => setTab('sale')}>For sale</button>
        <button aria-pressed={tab === 'sold'} onClick={() => setTab('sold')}>Sold</button>
      </div>
      {shown.length === 0
        ? <p className="empty">{tab === 'sale' ? 'Nothing for sale right now.' : 'Nothing sold yet.'}</p>
        : <div className="grid">{shown.map(l => <Card key={l.id} listing={l} selected={String(l.id) === selectedId} onOpen={onOpen} />)}</div>}
    </div>
  );
}
