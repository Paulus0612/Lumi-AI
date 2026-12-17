CREATE TABLE IF NOT EXISTS lesson_progress (
  account_hash TEXT PRIMARY KEY CHECK (length(account_hash) = 64),
  words INTEGER NOT NULL CHECK (words BETWEEN 0 AND 1073741823)
);
