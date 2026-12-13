-- loadHistory reads the latest turns of one conversation on every chat request.
create index if not exists messages_conversation_created_idx
  on messages (conversation_id, created_at);
