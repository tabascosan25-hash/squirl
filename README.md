# Squirl

DePauw's campus thrift marketplace. React and TypeScript, built with Vite, with Supabase behind it and Netlify hosting.

## Run it

Needs Node 22.12 or newer.

```sh
npm install
npm run dev        # http://localhost:5173, demo data
npm run build      # type check and build into dist/
```

`npm run dev` uses in-memory demo data, set in `.env.development`. To use the live database locally, add `.env.development.local` containing `VITE_DEMO=false`. Google sign-in then needs your local address allowed in Supabase.

`npm run preview` serves the production build, which **uses the live database**.

## Layout

| Path | Contents |
|---|---|
| `src/api/` | Data layer: `supabase.ts` and `demo.ts` behind one `Api` type |
| `src/features/` | Sign-in, listings, item, sell, notifications |
| `src/components/` | Shared pieces |
| `src/lib/` | Formatting, deadlines, item links |
| `public/` | Service worker, manifest, icons, privacy page |
| `supabase/` | Backend notes |

Public settings (Supabase URL and publishable key, school domain, push key) are in `src/config.ts`.

## Deploy

Netlify runs `npm run build` and publishes `dist/`.
