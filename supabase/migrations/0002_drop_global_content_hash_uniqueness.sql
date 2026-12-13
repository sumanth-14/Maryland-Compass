-- ingestOne's "unchanged" check already scopes content_hash comparison to a
-- single url; content_hash was never meant to be unique across different
-- documents, and the global unique index wrongly rejects two distinct pages
-- that happen to extract to identical text.
drop index if exists documents_content_hash_idx;
