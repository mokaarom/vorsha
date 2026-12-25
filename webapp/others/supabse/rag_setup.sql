-- Enable pgvector extension for RAG
create extension if not exists vector;

-- Documents table for Vorsha government service guides
create table if not exists public.documents (
  id bigserial primary key,
  title text not null,
  content text not null,
  embedding vector(768)
);

-- Grants for Supabase client access
grant usage on schema public to anon, authenticated;
grant select on public.documents to anon, authenticated;

-- Similarity search RPC function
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
