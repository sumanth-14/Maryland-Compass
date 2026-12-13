-- A citation keeps its copied title/url/snippet when the chunk it pointed at is
-- replaced during re-ingestion, so deleting a chunk clears the link, not the row.
alter table message_sources alter column chunk_id drop not null;
alter table message_sources drop constraint if exists message_sources_chunk_id_fkey;
alter table message_sources
  add constraint message_sources_chunk_id_fkey
  foreign key (chunk_id) references chunks(id) on delete set null;

-- Hybrid retrieval: top-20 by vector cosine distance and top-20 by full-text rank,
-- merged with reciprocal-rank fusion. `similarity` is cosine similarity so callers
-- can apply a relevance threshold (RRF scores are rank-based, not comparable to one).
create or replace function match_chunks(
  query_embedding vector(512),
  query_text text,
  match_count int default 6
)
returns table (
  chunk_id uuid,
  document_id uuid,
  title text,
  url text,
  heading text,
  text text,
  similarity float8,
  score float8
)
language sql
stable
as $$
  with vec as (
    select c.id, row_number() over (order by c.embedding <=> query_embedding) as rnk
    from chunks c
    where c.embedding is not null
    order by c.embedding <=> query_embedding
    limit 20
  ),
  fts as (
    select c.id,
           row_number() over (
             order by ts_rank_cd(c.text_search, websearch_to_tsquery('english', query_text)) desc
           ) as rnk
    from chunks c
    where c.text_search @@ websearch_to_tsquery('english', query_text)
    order by ts_rank_cd(c.text_search, websearch_to_tsquery('english', query_text)) desc
    limit 20
  ),
  fused as (
    select u.id, sum(1.0 / (60 + u.rnk))::float8 as score
    from (select id, rnk from vec union all select id, rnk from fts) u
    group by u.id
  )
  select c.id, c.document_id, d.title, d.url, c.heading, c.text,
         (1 - (c.embedding <=> query_embedding))::float8,
         f.score
  from fused f
  join chunks c on c.id = f.id
  join documents d on d.id = c.document_id
  order by f.score desc
  limit match_count;
$$;

notify pgrst, 'reload schema';
