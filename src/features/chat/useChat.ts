import { useCallback, useEffect, useState } from 'react';
import { api, type ChatThread } from '../../api';

/** Conversation list and unread count. Refreshes every 15 seconds while the page is visible. */
export function useChat() {
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const load = useCallback(async () => {
    try { setThreads(await api.chatThreads()); } catch (e) { console.error(e); }
  }, []);
  useEffect(() => {
    void load();
    const id = window.setInterval(() => { if (document.visibilityState === 'visible') void load(); }, 15000);
    return () => window.clearInterval(id);
  }, [load]);
  const unread = threads.reduce((n, t) => n + t.unread, 0);
  return { threads, unread, load };
}
