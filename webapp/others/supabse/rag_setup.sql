-- ============================================================================
-- 1. Profiles Table
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  nid_number text,
  avatar_url text,
  language_mode text default 'bilingual',
  view_density text default 'compact',
  updated_at timestamptz default now()
);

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
-- 2. Chats & Messages Tables (Chat History)
-- ============================================================================
create table if not exists public.chats (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  created_at timestamptz default now()
);

alter table public.chats enable row level security;

drop policy if exists "Users can view own chats" on public.chats;
create policy "Users can view own chats"
  on public.chats for select using (auth.uid() = user_id);

drop policy if exists "Users can insert own chats" on public.chats;
create policy "Users can insert own chats"
  on public.chats for insert with check (auth.uid() = user_id);

drop policy if exists "Users can delete own chats" on public.chats;
create policy "Users can delete own chats"
  on public.chats for delete using (auth.uid() = user_id);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid references public.chats(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz default now()
);

alter table public.messages enable row level security;

drop policy if exists "Users can view own messages" on public.messages;
create policy "Users can view own messages"
  on public.messages for select using (auth.uid() = user_id);

drop policy if exists "Users can insert own messages" on public.messages;
create policy "Users can insert own messages"
  on public.messages for insert with check (auth.uid() = user_id);

-- ============================================================================
-- 3. RAG Documents Table (pgvector)
-- ============================================================================
create extension if not exists vector;

create table if not exists public.documents (
  id bigserial primary key,
  title text not null,
  content text not null,
  embedding vector(768)
);

-- ============================================================================
-- 4. Grants
-- ============================================================================
grant usage on schema public to anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, delete on public.chats to authenticated;
grant select, insert on public.messages to authenticated;
grant select on public.documents to anon, authenticated;

-- ============================================================================
-- 5. Similarity Search RPC Function
-- ============================================================================
create or replace function public.match_documents (
  query_embedding vector(768),
  match_threshold float default 0.5,
  match_count int default 4
)
returns table (
  id bigint,
  title text,
  content text,
  similarity float
)
language sql stable
as $$
  select
    documents.id,
    documents.title,
    documents.content,
    1 - (documents.embedding <=> query_embedding) as similarity
  from documents
  where 1 - (documents.embedding <=> query_embedding) > match_threshold
  order by documents.embedding <=> query_embedding
  limit match_count;
$$;
