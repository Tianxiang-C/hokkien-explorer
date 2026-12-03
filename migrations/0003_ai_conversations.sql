-- Additive migration: no existing tables or user records are changed.
CREATE TABLE IF NOT EXISTS ai_conversations (
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 id TEXT NOT NULL,
 title TEXT NOT NULL,
 provider TEXT NOT NULL CHECK(provider IN ('deepseek','gemini','openai-api')),
 mode TEXT NOT NULL CHECK(mode IN ('free','word')),
 word_id TEXT,
 payload TEXT NOT NULL,
 revision INTEGER NOT NULL CHECK(revision>=1),
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL,
 CHECK((mode='free' AND word_id IS NULL) OR (mode='word' AND word_id IS NOT NULL)),
 PRIMARY KEY(user_id,id)
);
CREATE INDEX IF NOT EXISTS ai_conversations_recent ON ai_conversations(user_id,updated_at DESC,id);
