import { useCallback, useEffect, useState } from 'react';
import { api, type Notification as Notice } from '../../api';
import { currentSubscription, disablePush, enablePush, pushSupported } from './push';

export function useNotifications(toast: (msg: string) => void) {
  const [items, setItems] = useState<Notice[]>([]);
  const [pushOn, setPushOn] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api.notifications();
      setItems(data);
      return data;
    } catch (e) {
      console.error(e);
      return [];
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') void load(); }, 60000);
    return () => window.clearInterval(timer);
  }, [load]);

  // If this device already has push on, make sure the server still knows it.
  useEffect(() => {
    currentSubscription().then(async sub => {
      if (!sub || !pushSupported || Notification.permission !== 'granted') return;
      setPushOn(true);
      await api.savePush(sub.toJSON());
    }).catch(() => {});
  }, []);

  const markRead = useCallback(async () => {
    try { await api.markNotificationsRead(); } catch (e) { console.error(e); }
  }, []);

  async function togglePush(on: boolean) {
    setPushBusy(true);
    try {
      if (on) {
        const allowed = await enablePush();
        setPushOn(allowed);
        toast(allowed ? 'Push alerts are on 📲' : 'Notifications were not allowed');
      } else {
        await disablePush();
        setPushOn(false);
        toast('Push alerts are off');
      }
    } catch (e) {
      console.error(e);
      toast('Could not change alerts: ' + (e as Error).message);
    } finally {
      setPushBusy(false);
    }
  }

  return { items, load, markRead, pushOn, pushBusy, togglePush };
}
