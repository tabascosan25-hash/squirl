# Backend

The backend is not in this repo yet. The client depends on the following, which should be exported here:

- Tables: `listings`, `comments`, `comment_contacts`, `notifications`, `push_subscriptions`
- Function: `add_comment`
- Storage bucket: `photos`
- Row level security and storage policies
- Whatever creates notifications, sends reminders and delivers push messages

Never commit secret keys.

## Chat and notification choices

`supabase/chat.sql` creates `chat_messages` and `notify_prefs` with row level security. Review it and run it yourself.

Delivery is not built. Something on the server has to react to each new `chat_messages` row, read the recipient's `notify_prefs`, and:

- always create an in-app notification (the app only shows the chat list itself today),
- send a web push if `push` is on (reuses `push_subscriptions`),
- send an email to `email_address` if `email` is on (needs an email provider and a verified sender),
- send a text to `phone` if `sms` is on (needs an SMS provider; phone numbers should be verified before use).

Keep provider keys in server secrets, never in this repo.

## Item details

`supabase/item-details.sql` adds an optional `details` json column on `listings` (width, length, and for clothing: gender, type, brand, size, style). Run it before sellers save details. Until then the app leaves `details` out of what it sends.
