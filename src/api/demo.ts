import type { Api, Session, User } from './types';

// In-memory data for local development. Resets on reload.
export function createDemoApi(): Api {
  const me: User = { id:'demo-me', email:'you@depauw.edu', user_metadata:{ full_name:'You (demo)' } };
  let svgCount = 0;
  const svg = (_label: string, _bg: string) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><!--${++svgCount}--><rect width="400" height="400" fill="#fdf7dd"/><rect x="130" y="110" width="140" height="180" fill="none" stroke="#432f2e" stroke-width="2"/><path d="M130 200h140" fill="none" stroke="#432f2e" stroke-width="2"/></svg>`);
  const h = (n: number) => new Date(Date.now() - n*3600e3).toISOString();
  const hf = (n: number) => new Date(Date.now() + n*3600e3).toISOString();
  let L: any[] = [
    { id:'1', seller_id:'u2', seller_name:'Maya Chen', title:'Mini fridge 3.2 cu ft', price:40, obo:true, category:'Electronics & Appliances', condition:'Good', description:'Works great, freezer section too. Pickup at Hogate.', contact:'@maya.c', photos:[svg('x','#dfeef7'),svg('x','#eef7df')], status:'Available', created_at:h(2), offer_deadline:hf(30) },
    { id:'2', seller_id:'demo-me', seller_name:'You (demo)', title:'Monitor 24" 1080p', price:null, obo:false, category:'Electronics & Appliances', condition:'Like new', description:'HDMI cable included.', contact:'', photos:[svg('x','#ece6f7')], status:'Available', created_at:h(5), offer_deadline:hf(-3) },
    { id:'3', seller_id:'u3', seller_name:'Jordan Lee', title:'Twin XL comforter', price:10, obo:false, category:'Bedding & Linens', condition:'Good', description:'Machine washable, gray.', contact:'', photos:[svg('x','#f3e6d8')], status:'Reserved', created_at:h(26) },
    { id:'4', seller_id:'u4', seller_name:'Ava R', title:'Econ 101 textbook (Mankiw)', price:0, obo:false, category:'Textbooks & School Supplies', condition:'Fair', description:'Some highlighting. Free!', contact:'', photos:[svg('x','#f7f0d9')], status:'Available', created_at:h(50), offer_deadline:hf(300) },
    { id:'5', seller_id:'u5', seller_name:'Sam P', title:'Acoustic guitar', price:60, obo:true, category:'Sports & Music', condition:'Good', description:'Yamaha, new strings.', contact:'@samplays', photos:[svg('x','#f7e0d9')], status:'Sold', created_at:h(90) },
    { id:'6', seller_id:'u2', seller_name:'Maya Chen', title:'Desk lamp', price:8, obo:false, category:'Room Decor', condition:'Like new', description:'', contact:'', photos:[], status:'Available', created_at:h(120), offer_deadline:hf(200) },
    { id:'7', seller_id:'u3', seller_name:'Jordan Lee', title:'Straight-leg jeans', price:18, obo:true, category:'Clothing & Accessories', condition:'Good', description:'Light wash, no tears.', contact:'', photos:[], status:'Available', created_at:h(8), offer_deadline:hf(90), details:{ gender:'Unisex', type:['Jeans'], brand:'Levi\'s', size:'30x32', was_price:'30', width:'16', length:'32', style:['Casual','Vintage'] } },
  ];
  let C: any[] = [
    { id:'c1', listing_id:'1', user_id:'u3', user_name:'Jordan Lee', body:'Would you take $30?', offer:30, created_at:h(1.5) },
    { id:'c2', listing_id:'1', user_id:'u5', user_name:'Sam P', body:'$35 and I can pick up today', offer:35, created_at:h(1) },
    { id:'c3', listing_id:'1', user_id:'u2', user_name:'Maya Chen', body:'Thanks both! Sam, DM me', offer:null, created_at:h(.5) },
    { id:'c4', listing_id:'2', user_id:'u4', user_name:'Ava R', body:'Is it still available?', offer:null, created_at:h(3) },
  ];
  let N: any[] = [
    { id:'n1', user_id:'demo-me', listing_id:'2', kind:'comment', actor_name:'Ava R', amount:null, listing_title:'Monitor 24" 1080p', detail:null, read_at:null, created_at:h(3) },
    { id:'n2', user_id:'demo-me', listing_id:'1', kind:'outbid', actor_name:'Sam P', amount:35, listing_title:'Mini fridge 3.2 cu ft', detail:null, read_at:null, created_at:h(1) },
  ];
  let M: any[] = [
    { id:'m1', listing_id:'2', sender_id:'u4', recipient_id:'demo-me', sender_name:'Ava R', body:'Hi! Is the monitor still available? I can pick up tomorrow.', created_at:h(3), read_at:null },
    { id:'m2', listing_id:'1', sender_id:'u2', recipient_id:'demo-me', sender_name:'Maya Chen', body:'Thanks for the offer. Does 5pm work?', created_at:h(1), read_at:null },
  ];
  let prefs = { push: false, email: false, email_address: '', sms: false, phone: '' };
  let session: Session | null = null;
  let authCb: (s: Session | null) => void = () => {};

  return {
    photoUrl: p => p,
    thumbUrl: p => p,
    async session() { return session; },
    onAuth(cb) { authCb = cb; return () => { authCb = () => {}; }; },
    async signIn() { session = { user: me }; authCb(session); },
    async signOut() { session = null; authCb(null); },
    async listListings() {
      return L.map(l => {
        const cs = C.filter(c => c.listing_id === l.id);
        return { ...l, top_offer: Math.max(-1, ...cs.map(c => c.offer ?? -1)), comment_count: cs.length };
      });
    },
    async comments(id) {
      const l = L.find(x => x.id === id);
      return C.filter(c => c.listing_id === id).map(c => ({ ...c, contact: (c.user_id === me.id || l?.seller_id === me.id) ? (c.contact || null) : null }));
    },
    async addComment(row) { C.push({ id: 'c' + Math.random(), user_id: me.id, created_at: new Date().toISOString(), ...row }); },
    async deleteComment(id) { C = C.filter(c => c.id !== id); },
    async notifications() { return [...N].sort((a, b) => b.created_at.localeCompare(a.created_at)); },
    async markNotificationsRead() { N.forEach(n => { n.read_at = n.read_at || new Date().toISOString(); }); },
    async savePush() {},
    async deletePush() {},
    async upload(_userId, blob) {
      return new Promise<string>(resolve => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.readAsDataURL(blob);
      });
    },
    async createListing(row) { L.unshift({ id: String(Math.random()), seller_id: me.id, created_at: new Date().toISOString(), status: 'Available', ...row }); },
    async setStatus(id, status) { L.find(l => l.id === id).status = status; },
    async updateListing(id, row) { Object.assign(L.find(l => l.id === id), row); },
    async removePhotos() {},
    async deleteListing(l) { L = L.filter(x => x.id !== l.id); },
    async chatMessages(listingId, otherId) {
      return M.filter(m => m.listing_id === listingId && (m.sender_id === otherId || m.recipient_id === otherId)).sort((a, b) => a.created_at.localeCompare(b.created_at));
    },
    async sendChat(row) { M.push({ id: 'm' + Math.random(), sender_id: me.id, created_at: new Date().toISOString(), read_at: null, ...row }); },
    async chatThreads() {
      const by = new Map<string, any>();
      for (const m of [...M].sort((a, b) => a.created_at.localeCompare(b.created_at))) {
        const mineMsg = m.sender_id === me.id;
        const other = mineMsg ? m.recipient_id : m.sender_id;
        const key = m.listing_id + '|' + other;
        const l = L.find(x => x.id === m.listing_id);
        const prev = by.get(key);
        const name = mineMsg ? (prev?.other_name ?? (other === l?.seller_id ? l.seller_name : 'Buyer')) : m.sender_name;
        by.set(key, { listing_id: m.listing_id, listing_title: l?.title ?? 'Item', other_id: other, other_name: name, last_body: m.body, last_at: m.created_at,
          unread: (prev?.unread ?? 0) + (!mineMsg && !m.read_at ? 1 : 0) });
      }
      return [...by.values()].sort((a, b) => b.last_at.localeCompare(a.last_at));
    },
    async markChatRead(listingId, otherId) {
      M.forEach(m => { if (m.listing_id === listingId && m.sender_id === otherId && m.recipient_id === me.id) m.read_at = m.read_at || new Date().toISOString(); });
    },
    async notifyPrefs() { return { ...prefs }; },
    async saveNotifyPrefs(p) { prefs = { ...p }; },
  };
}
