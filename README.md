# Stellar Library

A digital library for books, knowledge articles and reading notes.

## Current starter

- Responsive library discovery UI with categories and search
- Book detail view with editor and AI summary fields
- Google OAuth and email OTP client integration (requires Supabase configuration)
- IndexedDB offline-download foundation for PDF and EPUB files
- PWA manifest and service-worker app-shell caching
- Initial PostgreSQL schema with Row Level Security policies in `supabase/schema.sql`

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

The visible book cards are demo content. Book upload, reader rendering, API import, admin management, user-to-user sharing and live metrics require the connected backend and are not represented as production-ready yet. Do not upload copyrighted books unless you have permission or the applicable rights.

## Deployment

The repository is intended for Vercel. Build command: `npm run build`; output directory: `dist`. Configure the environment variables in Vercel before enabling authentication.