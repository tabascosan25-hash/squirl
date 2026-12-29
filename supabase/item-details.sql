-- Optional extra facts about a listing: width, length, and for clothing gender, type, brand, size and style tags.
-- Not applied. Run it in the Supabase SQL editor before sellers can save these details.
-- Until then the app leaves `details` out of what it sends, so nothing breaks.
alter table listings add column if not exists details jsonb;
