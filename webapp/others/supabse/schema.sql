-- ============================================================================
-- Vorsha Database Schema (Supabase Postgres SQL)
-- Auth, Profiles, Multi-Turn Chats & Messages ONLY (NO online RAG / pgvector)
-- ============================================================================

-- Optional cleanup if online RAG was previously created:
drop function if exists public.match_documents;
drop table if exists public.documents;

-- ============================================================================
-- 1. Profiles Table
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  nid_number text,
  avatar_url text,
  language_mode text default 'bilingual' check (language_mode in ('bilingual', 'bn', 'en')),
  view_density text default 'compact' check (view_density in ('default', 'compact', 'spacious')),
  updated_at timestamptz default now()
);

alter table public.profiles add column if not exists updated_at timestamptz default now();

alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

-- ============================================================================
-- 2. Chats & Messages Tables (Persistent Multi-Turn Chat & Voice History)
-- ============================================================================
create table if not exists public.chats (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Ensure column exists on existing deployments before creating the index
alter table public.chats add column if not exists updated_at timestamptz default now();

create index if not exists chats_user_updated_idx
  on public.chats (user_id, updated_at desc);

alter table public.chats enable row level security;

drop policy if exists "Users can view own chats" on public.chats;
create policy "Users can view own chats"
  on public.chats for select using (auth.uid() = user_id);

drop policy if exists "Users can insert own chats" on public.chats;
create policy "Users can insert own chats"
  on public.chats for insert with check (auth.uid() = user_id);

drop policy if exists "Users can update own chats" on public.chats;
create policy "Users can update own chats"
  on public.chats for update using (auth.uid() = user_id);

drop policy if exists "Users can delete own chats" on public.chats;
create policy "Users can delete own chats"
  on public.chats for delete using (auth.uid() = user_id);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid references public.chats(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  input_mode text not null default 'text' check (input_mode in ('text', 'voice')),
  sources jsonb default '[]'::jsonb,
  attachments jsonb default '[]'::jsonb,
  created_at timestamptz default now()
);

-- Safe additive columns for existing deployments created from the old SQL
alter table public.messages add column if not exists input_mode text not null default 'text';
alter table public.messages add column if not exists sources jsonb default '[]'::jsonb;
alter table public.messages add column if not exists attachments jsonb default '[]'::jsonb;

create index if not exists messages_chat_created_idx
  on public.messages (chat_id, created_at asc);

alter table public.messages enable row level security;

drop policy if exists "Users can view own messages" on public.messages;
create policy "Users can view own messages"
  on public.messages for select using (auth.uid() = user_id);

drop policy if exists "Users can insert own messages" on public.messages;
create policy "Users can insert own messages"
  on public.messages for insert with check (auth.uid() = user_id);

drop policy if exists "Users can delete own messages" on public.messages;
create policy "Users can delete own messages"
  on public.messages for delete using (auth.uid() = user_id);

-- ============================================================================
-- 3. Grants
-- ============================================================================
grant usage on schema public to anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.chats to authenticated;
grant select, insert, delete on public.messages to authenticated;
