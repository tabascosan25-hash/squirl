import { createClient } from '@supabase/supabase-js';
import { SCHOOL_DOMAIN, SUPABASE_ANON_KEY, SUPABASE_URL } from '../config';
import type { Api } from './types';

const thumbPath = (p: string) => p.replace(/\.jpg$/, '_t.jpg');

export function createSupabaseApi(): Api {
  const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const photoUrl = (p: string) => sb.storage.from('photos').getPublicUrl(p).data.publicUrl;
  const removePhotos = async (paths: string[]) => {
    if (paths.length) await sb.storage.from('photos').remove([...paths, ...paths.map(thumbPath)]);
  };

  return {
    photoUrl,
    thumbUrl: p => photoUrl(thumbPath(p)),
    async session() { const { data } = await sb.auth.getSession(); return data.session; },
    onAuth(cb) {
      // Deferred: querying inside this callback deadlocks supabase-js.
      const { data } = sb.auth.onAuthStateChange((_e, s) => { setTimeout(() => cb(s), 0); });
      return () => data.subscription.unsubscribe();
    },
    async signIn() {
      const { error } = await sb.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: location.origin + location.pathname, queryParams: { hd: SCHOOL_DOMAIN, prompt: 'select_account' } },
      });
      if (error) throw error;
    },
    async signOut() { await sb.auth.signOut(); },
    async listListings() {
      const { data, error } = await sb.from('listings').select('*, comments(offer)').order('created_at', { ascending: false });
      if (error) throw error;
      return data.map(({ comments, ...l }: any) => ({
        ...l,
        top_offer: Math.max(-1, ...(comments ?? []).map((c: { offer: number | null }) => c.offer ?? -1)),
        comment_count: (comments ?? []).length,
      }));
    },
    async comments(id) {
      const { data, error } = await sb.from('comments').select('*, comment_contacts(contact)').eq('listing_id', id).order('created_at');
      if (error) throw error;
      return data.map(({ comment_contacts: cc, ...c }: any) => ({ ...c, contact: (Array.isArray(cc) ? cc[0]?.contact : cc?.contact) || null }));
    },
    async addComment(row) {
      const { error } = await sb.rpc('add_comment', {
        p_listing: row.listing_id, p_user_name: row.user_name, p_body: row.body, p_offer: row.offer, p_contact: row.contact || null,
      });
      if (error) throw error;
    },
    async deleteComment(id) { const { error } = await sb.from('comments').delete().eq('id', id); if (error) throw error; },
    async notifications() {
      const { data, error } = await sb.from('notifications').select('*').order('created_at', { ascending: false }).limit(40);
      if (error) throw error;
      return data;
    },
    async markNotificationsRead() {
      const { error } = await sb.from('notifications').update({ read_at: new Date().toISOString() }).is('read_at', null);
      if (error) throw error;
    },
    async savePush(sub) {
      const k = sub.keys || {};
      const { error } = await sb.from('push_subscriptions').upsert({ endpoint: sub.endpoint, p256dh: k.p256dh, auth: k.auth }, { onConflict: 'endpoint' });
      if (error) throw error;
    },
    async deletePush(endpoint) { const { error } = await sb.from('push_subscriptions').delete().eq('endpoint', endpoint); if (error) throw error; },
    async upload(userId, blob, thumb) {
      const path = `${userId}/${crypto.randomUUID()}.jpg`;
      const opts = { contentType: 'image/jpeg', upsert: false, cacheControl: '31536000' }; // photos never change, so phones can keep them
      const { error } = await sb.storage.from('photos').upload(path, blob, opts);
      if (error) throw error;
      if (thumb) await sb.storage.from('photos').upload(thumbPath(path), thumb, opts); // small copy for the grid
      return path;
    },
    async createListing(row) { const { error } = await sb.from('listings').insert(row); if (error) throw error; },
    async setStatus(id, status) { const { error } = await sb.from('listings').update({ status }).eq('id', id); if (error) throw error; },
    async updateListing(id, row) { const { error } = await sb.from('listings').update(row).eq('id', id); if (error) throw error; },
    removePhotos,
    async deleteListing(l) {
      // Row first: if this fails, the listing keeps its photos.
      const { error } = await sb.from('listings').delete().eq('id', l.id);
      if (error) throw error;
      try { await removePhotos(l.photos ?? []); } catch (e) { console.error(e); }
    },
    async chatMessages(listingId, otherId) {
      const { data, error } = await sb.from('chat_messages').select('*').eq('listing_id', listingId)
        .or(`sender_id.eq.${otherId},recipient_id.eq.${otherId}`).order('created_at');
      if (error) throw error;
      return data;
    },
    async sendChat(row) { const { error } = await sb.from('chat_messages').insert(row); if (error) throw error; },
    async chatThreads() {
      const { data: auth } = await sb.auth.getUser();
      const me = auth.user?.id;
      const { data, error } = await sb.from('chat_messages').select('*, listings(title)').order('created_at', { ascending: false }).limit(300);
      if (error) throw error;
      const by = new Map<string, any>();
      for (const m of data as any[]) { // newest first, so the first row per thread is the latest
        const mineMsg = m.sender_id === me;
        const other = mineMsg ? m.recipient_id : m.sender_id;
        const key = m.listing_id + '|' + other;
        const t = by.get(key) ?? { listing_id: m.listing_id, listing_title: m.listings?.title ?? 'Item', other_id: other, other_name: '', last_body: m.body, last_at: m.created_at, unread: 0 };
        if (!mineMsg) { t.other_name = t.other_name || m.sender_name; if (!m.read_at) t.unread++; }
        by.set(key, t);
      }
      return [...by.values()].map(t => ({ ...t, other_name: t.other_name || 'Someone' }));
    },
    async markChatRead(listingId, otherId) {
      const { error } = await sb.from('chat_messages').update({ read_at: new Date().toISOString() })
        .eq('listing_id', listingId).eq('sender_id', otherId).is('read_at', null);
      if (error) throw error;
    },
    async notifyPrefs() {
      const { data, error } = await sb.from('notify_prefs').select('*').maybeSingle();
      if (error) throw error;
      return { push: !!data?.push, email: !!data?.email, email_address: data?.email_address ?? '', sms: !!data?.sms, phone: data?.phone ?? '' };
    },
    async saveNotifyPrefs(p) {
      const { data: auth } = await sb.auth.getUser();
      const { error } = await sb.from('notify_prefs').upsert({ user_id: auth.user!.id, ...p }, { onConflict: 'user_id' });
      if (error) throw error;
    },
  };
}
