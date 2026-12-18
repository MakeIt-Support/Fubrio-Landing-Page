create extension if not exists pgcrypto;

create table if not exists public.products (
  id text primary key,
  name text not null,
  tagline text not null default '',
  description text not null default '',
  tags jsonb not null default '[]'::jsonb,
  technologies jsonb not null default '[]'::jsonb,
  stat_one_label text not null default '',
  stat_one_value text not null default '',
  stat_two_label text not null default '',
  stat_two_value text not null default '',
  link text not null default '',
  status text not null default 'Live',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.services (
  id text primary key,
  name text not null,
  summary text not null default '',
  category text not null default 'Build',
  deliverables jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.posts (
  id text primary key,
  title text not null,
  excerpt text not null default '',
  content text not null default '',
  tag text not null default 'Studio',
  read_time integer not null default 4,
  published_at date not null default current_date,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.team_members (
  id text primary key,
  name text not null,
  role text not null,
  bio text not null default '',
  photo text,
  email text,
  linkedin text,
  website text,
  founder boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique,
  role text not null check (role in ('project', 'partnership')),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 5 and 200 and email like '%@%'),
  handle text,
  company text,
  website text,
  audience_scale text,
  budget text,
  message text not null check (char_length(message) between 1 and 4000),
  consent boolean not null check (consent = true),
  created_at timestamptz not null default now()
);

create table if not exists public.subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (char_length(email) between 5 and 200 and email like '%@%'),
  created_at timestamptz not null default now()
);

alter table public.products enable row level security;
alter table public.services enable row level security;
alter table public.posts enable row level security;
alter table public.team_members enable row level security;
alter table public.inquiries enable row level security;
alter table public.subscribers enable row level security;

drop policy if exists "public read products" on public.products;
create policy "public read products" on public.products for select using (true);
drop policy if exists "public read services" on public.services;
create policy "public read services" on public.services for select using (true);
drop policy if exists "public read posts" on public.posts;
create policy "public read posts" on public.posts for select using (true);
drop policy if exists "public read team" on public.team_members;
create policy "public read team" on public.team_members for select using (true);
drop policy if exists "public create inquiries" on public.inquiries;
create policy "public create inquiries" on public.inquiries for insert to anon, authenticated with check (consent = true);
drop policy if exists "public create subscribers" on public.subscribers;
create policy "public create subscribers" on public.subscribers for insert to anon, authenticated with check (true);

revoke all on public.inquiries from anon, authenticated;
revoke all on public.subscribers from anon, authenticated;
grant select on public.products, public.services, public.posts, public.team_members to anon, authenticated;
grant insert (ref, role, name, email, handle, company, website, audience_scale, budget, message, consent) on public.inquiries to anon, authenticated;
grant insert (email) on public.subscribers to anon, authenticated;

notify pgrst, 'reload schema';
