import { useState } from 'react';
import { api, type Listing } from '../../api';
import Icon from '../../components/Icon';

export default function Gallery({ listing: l }: { listing: Listing }) {
  const [index, setIndex] = useState(0);
  const photos = l.photos ?? [];
  return (
    <div>
      <div className="gallery" onScroll={e => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {photos.length
          ? photos.map((p, i) => <img key={p} loading={i ? 'lazy' : undefined} decoding="async" src={api.photoUrl(p)} alt="" />)
          : <div className="thumb"><Icon name="box" size={72} /></div>}
      </div>
      {photos.length > 1 && <div className="dots" style={{ marginTop: 8 }}>{photos.map((p, i) => <span key={p} className={i === index ? 'on' : ''} />)}</div>}
    </div>
  );
}
