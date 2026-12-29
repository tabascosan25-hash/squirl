import { useCallback, useRef, useState } from 'react';
import { api, type Listing } from '../../api';

export function useListings(toast: (msg: string) => void) {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loaded, setLoaded] = useState(false);
  const latest = useRef(0);

  const refresh = useCallback(async () => {
    const request = ++latest.current;
    try {
      const data = await api.listListings();
      if (request === latest.current) setListings(data); // ignore slower, older responses
    } catch (e) {
      console.error(e);
      toast('Could not load listings: ' + (e as Error).message);
    } finally {
      setLoaded(true);
    }
  }, [toast]);

  return { listings, loaded, refresh };
}
