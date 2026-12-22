-- Stellar Library initial schema.
-- Apply only after connecting the intended Supabase project and reviewing this migration.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author text not null,
  description text,
  category text not null,
  published_year integer,
  language text not null default 'en',
  cover_path text,
  pdf_path text,
  epub_path text,
  external_source text,
  external_id text,
  editor_summary text,
  ai_summary text,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint books_has_readable_file check (pdf_path is not null or epub_path is not null)
);

create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id),
  title text not null,
  slug text not null unique,
  body text not null,
  cover_path text,
  status text not null default 'draft' check (status in ('draft','published')),
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.book_likes (
  user_id uuid not null references auth.users(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, book_id)
);

create table if not exists public.book_views (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  book_id uuid not null references public.books(id) on delete cascade,
  viewed_at timestamptz not null default now()
);

create table if not exists public.reading_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  locator jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, book_id)
);

create index if not exists books_status_category_idx on public.books(status, category);
create index if not exists book_views_book_id_idx on public.book_views(book_id);
create index if not exists blog_posts_status_published_idx on public.blog_posts(status, published_at desc);

alter table public.profiles enable row level security;
alter table public.books enable row level security;
alter table public.blog_posts enable row level security;
alter table public.book_likes enable row level security;
alter table public.book_views enable row level security;
alter table public.reading_progress enable row level security;

create policy "profiles are publicly readable" on public.profiles for select using (true);
create policy "users create own profile" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "users update own profile" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "published books are readable" on public.books for select using (status = 'published' or (select auth.jwt()->'app_metadata'->>'role') = 'admin');
create policy "admins manage books" on public.books for all to authenticated
  using ((select auth.jwt()->'app_metadata'->>'role') = 'admin')
  with check ((select auth.jwt()->'app_metadata'->>'role') = 'admin');

create policy "published posts are readable" on public.blog_posts for select using (status = 'published' or (select auth.jwt()->'app_metadata'->>'role') = 'admin');
create policy "admins manage posts" on public.blog_posts for all to authenticated
  using ((select auth.jwt()->'app_metadata'->>'role') = 'admin')
  with check ((select auth.jwt()->'app_metadata'->>'role') = 'admin');

create policy "likes are readable" on public.book_likes for select using (true);
create policy "users like as themselves" on public.book_likes for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "users remove own likes" on public.book_likes for delete to authenticated using ((select auth.uid()) = user_id);

create policy "views are readable" on public.book_views for select using (true);
create policy "signed-in users add views" on public.book_views for insert to authenticated with check (user_id is null or (select auth.uid()) = user_id);

create policy "users read own progress" on public.reading_progress for select to authenticated using ((select auth.uid()) = user_id);
create policy "users manage own progress" on public.reading_progress for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Storage buckets to create in Supabase Dashboard:
-- book-files: private; allow admins to upload; authenticated readers can access published book objects through signed URLs.
-- blog-images: public read; admins only upload/update/delete.
-- Set app_metadata.role = 'admin' only through trusted server-side admin tooling, never from user-editable user_metadata.


-- Draft records may be imported before a licensed reading file is uploaded.
alter table public.books drop constraint if exists books_has_readable_file;
alter table public.books add constraint books_published_has_readable_file
  check (status <> 'published' or pdf_path is not null or epub_path is not null);

-- Personal bookmarks are separate from the last reading position.
create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  locator jsonb not null,
  note text,
  created_at timestamptz not null default now()
);
create index if not exists bookmarks_user_book_idx on public.bookmarks(user_id, book_id);
alter table public.bookmarks enable row level security;
create policy "users read own bookmarks" on public.bookmarks
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "users create own bookmarks" on public.bookmarks
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "users update own bookmarks" on public.bookmarks
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "users delete own bookmarks" on public.bookmarks
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Share a published library title with another registered member.
create table if not exists public.book_shares (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  shared_by uuid not null references auth.users(id) on delete cascade,
  shared_with uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz,
  revoked_at timestamptz,
  constraint book_shares_not_self check (shared_by <> shared_with)
);
create index if not exists book_shares_recipient_idx on public.book_shares(shared_with, created_at desc);
alter table public.book_shares enable row level security;
create policy "members see shares involving them" on public.book_shares
  for select to authenticated using (
    (select auth.uid()) = shared_by or (select auth.uid()) = shared_with
  );
create policy "members share published books" on public.book_shares
  for insert to authenticated with check (
    (select auth.uid()) = shared_by
    and exists (
      select 1 from public.books
      where books.id = book_id and books.status = 'published'
    )
  );
create policy "members revoke their own shares" on public.book_shares
  for update to authenticated using ((select auth.uid()) = shared_by)
  with check ((select auth.uid()) = shared_by);
create policy "members delete their own shares" on public.book_shares
  for delete to authenticated using ((select auth.uid()) = shared_by);

-- Private book files and public blog imagery. Only trusted admins can write.
insert into storage.buckets (id, name, public)
values ('book-files', 'book-files', false), ('blog-images', 'blog-images', true)
on conflict (id) do update set public = excluded.public;

create policy "admins upload book files" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'book-files'
    and (select auth.jwt()->'app_metadata'->>'role') = 'admin'
  );
create policy "admins update book files" on storage.objects
  for update to authenticated using (
    bucket_id = 'book-files'
    and (select auth.jwt()->'app_metadata'->>'role') = 'admin'
  ) with check (
    bucket_id = 'book-files'
    and (select auth.jwt()->'app_metadata'->>'role') = 'admin'
  );
create policy "admins delete book files" on storage.objects
  for delete to authenticated using (
    bucket_id = 'book-files'
    and (select auth.jwt()->'app_metadata'->>'role') = 'admin'
  );
create policy "read published book files" on storage.objects
  for select to authenticated using (
    bucket_id = 'book-files'
    and (
      (select auth.jwt()->'app_metadata'->>'role') = 'admin'
      or exists (
        select 1 from public.books
        where books.status = 'published'
          and (books.pdf_path = storage.objects.name or books.epub_path = storage.objects.name)
      )
    )
  );
create policy "public read blog images" on storage.objects
  for select using (bucket_id = 'blog-images');
create policy "admins upload blog images" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'blog-images'
    and (select auth.jwt()->'app_metadata'->>'role') = 'admin'
  );
create policy "admins update blog images" on storage.objects
  for update to authenticated using (
    bucket_id = 'blog-images'
    and (select auth.jwt()->'app_metadata'->>'role') = 'admin'
  ) with check (
    bucket_id = 'blog-images'
    and (select auth.jwt()->'app_metadata'->>'role') = 'admin'
  );
create policy "admins delete blog images" on storage.objects
  for delete to authenticated using (
    bucket_id = 'blog-images'
    and (select auth.jwt()->'app_metadata'->>'role') = 'admin'
  );
