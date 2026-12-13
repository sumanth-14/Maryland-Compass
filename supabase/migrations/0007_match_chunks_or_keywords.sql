-- Keyword half of hybrid search now matches ANY word of the question, not all of them.
-- websearch_to_tsquery ANDs every word, so a long natural question matched nothing.
-- Punctuation is turned into spaces and words are joined with the websearch "or" keyword;
-- user text still goes only through websearch_to_tsquery, so it cannot inject operators.
-- Same signature and result columns as 0003; the vector half and the fusion are unchanged.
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
  with q as (
    select websearch_to_tsquery(
      'english',
      regexp_replace(
        btrim(regexp_replace(query_text, '[^[:alnum:]]+', ' ', 'g')),
        '\s+', ' or ', 'g'
      )
    ) as tsq
  ),
  vec as (
    select c.id, row_number() over (order by c.embedding <=> query_embedding) as rnk
    from chunks c
    where c.embedding is not null
    order by c.embedding <=> query_embedding
    limit 20
  ),
  fts as (
    select c.id,
           row_number() over (order by ts_rank_cd(c.text_search, q.tsq) desc) as rnk
    from chunks c, q
    where c.text_search @@ q.tsq
    order by ts_rank_cd(c.text_search, q.tsq) desc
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
