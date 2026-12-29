-- Chat and notification preferences. NOT applied by the app: review, then run it yourself in the Supabase SQL editor.
-- Assumes the existing `listings` table has a uuid/text `id` and a `seller_id` column, and that auth.uid() is the user id.
-- Adjust the id types below if `listings.id` is not uuid.

create table if not exists chat_messages (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings(id) on delete cascade,
  sender_id uuid not null default auth.uid(),
  recipient_id uuid not null,
  sender_name text not null,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists chat_messages_listing_idx on chat_messages (listing_id, created_at);
create index if not exists chat_messages_recipient_idx on chat_messages (recipient_id, read_at);

alter table chat_messages enable row level security;

-- Only the two people in a conversation can read it.
create policy chat_read on chat_messages for select
  using (auth.uid() = sender_id or auth.uid() = recipient_id);

-- You can only send as yourself, and only to the seller or from the seller of that listing.
create policy chat_send on chat_messages for insert
  with check (
    auth.uid() = sender_id
    and sender_id <> recipient_id
    and exists (
      select 1 from listings l
      where l.id = listing_id
        and (l.seller_id = recipient_id or l.seller_id = sender_id)
    )
  );

-- The recipient may mark messages read. (Column-level limits: the client only sends read_at.)
create policy chat_mark_read on chat_messages for update
  using (auth.uid() = recipient_id) with check (auth.uid() = recipient_id);

create table if not exists notify_prefs (
  user_id uuid primary key default auth.uid(),
  push boolean not null default false,
  email boolean not null default false,
  email_address text not null default '' check (char_length(email_address) <= 200),
  sms boolean not null default false,
  phone text not null default '' check (char_length(phone) <= 30),
  updated_at timestamptz not null default now()
);
alter table notify_prefs enable row level security;
create policy prefs_own on notify_prefs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- PROPOSAL, not applied: make comments (offers and questions) visible only to their author and the seller.
-- The app already hides other people's comments, but only this policy enforces it. I could not see your current
-- policies on `comments`, so check them first, drop the existing select policy, then adapt this.
-- create policy comments_private_read on comments for select
--   using (
--     user_id = auth.uid()
--     or exists (select 1 from listings l where l.id = comments.listing_id and l.seller_id = auth.uid())
--   );
-- Note: listings(select comments(offer)) is used for the top offer and the comment count. With this policy those
-- numbers would only count what the viewer may see, so move them into a view or a column on `listings`.
