create extension if not exists pgcrypto;
create extension if not exists vector;

create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  url text not null unique,
  title text,
  content_hash text not null,
  fetched_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references documents(id) on delete cascade,
  chunk_index int not null,
  heading text,
  text text not null,
  embedding vector(512),
  text_search tsvector generated always as (to_tsvector('english', text)) stored
);

create index if not exists chunks_embedding_hnsw_idx
  on chunks using hnsw (embedding vector_cosine_ops);

create index if not exists chunks_text_search_idx
  on chunks using gin (text_search);

create table if not exists conversations (
  id uuid primary key default gen_random_uuid(),
  session_token text not null,
  created_at timestamptz not null default now()
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create table if not exists message_sources (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references messages(id) on delete cascade,
  chunk_id uuid not null references chunks(id),
  title text,
  url text,
  snippet text,
  score real
);

create table if not exists feedback (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references messages(id) on delete cascade,
  rating int,
  comment text,
  created_at timestamptz not null default now()
);

-- Anonymous sessions use the anon key client-side; all real reads/writes go
-- through the service-role server client. No anon policies are defined here,
-- so RLS alone blocks the anon/authenticated roles from the Postgrest API.
alter table documents enable row level security;
alter table chunks enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;
alter table message_sources enable row level security;
alter table feedback enable row level security;
