import { useState } from 'react';
import { api, type Listing } from '../../api';
import { CAT_ICON } from '../listings/categories';

export default function Gallery({ listing: l }: { listing: Listing }) {
  const [index, setIndex] = useState(0);
  const photos = l.photos ?? [];
  return (
    <>
      <div className="gallery" onScroll={e => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {photos.length
          ? photos.map((p, i) => <img key={p} loading={i ? 'lazy' : undefined} decoding="async" src={api.photoUrl(p)} alt="" />)
          : <div className="thumb" style={{ width: '100%', borderRadius: 14, fontSize: 80 }}>{CAT_ICON[l.category] || '📦'}</div>}
      </div>
      {photos.length > 1 && <div className="dots">{photos.map((p, i) => <span key={p} className={i === index ? 'on' : ''} />)}</div>}
    </>
  );
}
