# Stellar Library

A digital library for books, knowledge articles and reading notes.

## Current starter

- Responsive library discovery UI with categories and search
- External Open Library metadata search; only admins can import titles as drafts
- Admin workspace for book CRUD, PDF/EPUB uploads, dual summaries, and blog posts with images
- Google OAuth and email OTP client integration (requires Supabase configuration)
- PDF.js and EPUB.js reader with IndexedDB offline file storage
- PWA manifest and service-worker app-shell caching
- PostgreSQL schema with RLS for admin publishing, bookmarks, sharing and private book storage in `supabase/schema.sql`

## Local development

1. Install Node.js 20.19+ or 22.12+.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and set the Supabase URL and publishable key.
4. Run `npm run dev`.

## Supabase setup still required

- Create/connect a Supabase project and apply the SQL schema after reviewing it.
- Enable Google OAuth and email OTP in Supabase Auth.
- Add the production and preview callback URLs to Google OAuth and Supabase Auth URL configuration.
- Create private `book-files` and public `blog-images` storage buckets with policies.
- Set admin role using trusted server-side tooling in `app_metadata`; never trust client-editable user metadata.

## Important

The visible book cards are demo content. Live book records, admin publishing, file storage, authentication, reader access, bookmarks and sharing require the connected Supabase backend. External catalog search works without Supabase; importing titles requires an admin session. Do not upload copyrighted books unless you have permission or the applicable rights.

## Deployment

The repository is intended for Vercel. Build command: `npm run build`; output directory: `dist`. Configure the environment variables in Vercel before enabling authentication.