# Backend

The backend is not in this repo yet. The client depends on the following, which should be exported here:

- Tables: `listings`, `comments`, `comment_contacts`, `notifications`, `push_subscriptions`
- Function: `add_comment`
- Storage bucket: `photos`
- Row level security and storage policies
- Whatever creates notifications, sends reminders and delivers push messages

Never commit secret keys.
