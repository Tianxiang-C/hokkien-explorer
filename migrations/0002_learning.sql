CREATE TABLE IF NOT EXISTS study_records (
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 word_id TEXT NOT NULL,
 payload TEXT NOT NULL,
 revision INTEGER NOT NULL,
 PRIMARY KEY(user_id,word_id)
);
CREATE TABLE IF NOT EXISTS provider_keys (
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 provider TEXT NOT NULL,
 ciphertext TEXT NOT NULL,
 iv TEXT NOT NULL,
 PRIMARY KEY(user_id,provider)
);
