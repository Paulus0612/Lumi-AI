CREATE TABLE device_links (
    token_hash TEXT PRIMARY KEY NOT NULL CHECK (length(token_hash) = 64),
    account_hash TEXT NOT NULL CHECK (length(account_hash) = 64),
    kind TEXT NOT NULL CHECK (kind IN ('code', 'device')),
    expires_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX device_account ON device_links(account_hash, kind);
--> statement-breakpoint
CREATE UNIQUE INDEX pending_link ON device_links(account_hash) WHERE kind = 'code';
