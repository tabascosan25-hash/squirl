export type Status = 'Available' | 'Reserved' | 'Sold';

export interface User {
  id: string;
  email?: string;
  user_metadata?: { full_name?: string; name?: string; avatar_url?: string };
}
export interface Session { user: User }

/** Optional extra facts about an item. Stored in the `details` json column (see supabase/item-details.sql). */
export interface ItemDetails {
  width?: string;
  length?: string;
  gender?: string;
  type?: string[];
  brand?: string;
  size?: string;
  one_size?: boolean;
  /** Earlier, higher price. Shown struck through next to the current one. */
  was_price?: string;
  color?: string;
  style?: string[];
}

export interface ListingInput {
  title: string;
  price: number | null;
  obo: boolean;
  offer_deadline: string;
  category: string;
  condition: string;
  description: string;
  contact: string;
  photos: string[];
  /** Left out when empty so databases without the column keep working. */
  details?: ItemDetails;
}

export interface Listing extends Omit<ListingInput, 'offer_deadline' | 'photos'> {
  id: string;
  seller_id: string;
  seller_name: string;
  status: Status;
  created_at: string;
  offer_deadline?: string | null;
  photos: string[] | null;
  /** Highest offer, or -1 when there is none. */
  top_offer: number;
  comment_count: number;
}

export interface Comment {
  id: string;
  listing_id: string;
  user_id: string;
  user_name: string;
  body: string;
  offer: number | null;
  created_at: string;
  contact: string | null;
}

export interface NewComment {
  listing_id: string;
  user_name: string;
  body: string;
  offer: number | null;
  contact: string | null;
}

export interface Notification {
  id: string;
  listing_id: string | null;
  kind: string;
  actor_name: string | null;
  amount: number | null;
  listing_title: string | null;
  detail: string | null;
  read_at: string | null;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  listing_id: string;
  sender_id: string;
  recipient_id: string;
  sender_name: string;
  body: string;
  created_at: string;
  read_at: string | null;
}

export interface NewChatMessage {
  listing_id: string;
  recipient_id: string;
  sender_name: string;
  body: string;
}

/** One private conversation about one listing with one other person. */
export interface ChatThread {
  listing_id: string;
  listing_title: string;
  other_id: string;
  other_name: string;
  last_body: string;
  last_at: string;
  unread: number;
}

export interface NotifyPrefs {
  /** Chat messages always show in the app. */
  push: boolean;
  email: boolean;
  email_address: string;
  sms: boolean;
  phone: string;
}

export interface Api {
  photoUrl(path: string): string;
  thumbUrl(path: string): string;
  session(): Promise<Session | null>;
  /** Returns a function that unsubscribes. */
  onAuth(cb: (session: Session | null) => void): () => void;
  signIn(): Promise<void>;
  signOut(): Promise<void>;
  listListings(): Promise<Listing[]>;
  comments(listingId: string): Promise<Comment[]>;
  addComment(row: NewComment): Promise<void>;
  deleteComment(id: string): Promise<void>;
  notifications(): Promise<Notification[]>;
  markNotificationsRead(): Promise<void>;
  savePush(sub: PushSubscriptionJSON): Promise<void>;
  deletePush(endpoint: string): Promise<void>;
  upload(userId: string, blob: Blob, thumb?: Blob): Promise<string>;
  createListing(row: ListingInput & { seller_name: string }): Promise<void>;
  setStatus(id: string, status: Status): Promise<void>;
  updateListing(id: string, row: ListingInput): Promise<void>;
  removePhotos(paths: string[]): Promise<void>;
  deleteListing(listing: Listing): Promise<void>;
  chatMessages(listingId: string, otherId: string): Promise<ChatMessage[]>;
  sendChat(row: NewChatMessage): Promise<void>;
  chatThreads(): Promise<ChatThread[]>;
  markChatRead(listingId: string, otherId: string): Promise<void>;
  notifyPrefs(): Promise<NotifyPrefs>;
  saveNotifyPrefs(prefs: NotifyPrefs): Promise<void>;
}
