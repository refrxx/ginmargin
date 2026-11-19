CREATE TABLE IF NOT EXISTS shopee_tokens (
  shop_id text PRIMARY KEY CHECK (shop_id ~ '^[0-9]+$'),
  access_token_ciphertext text NOT NULL,
  access_token_iv text NOT NULL,
  access_token_tag text NOT NULL,
  refresh_token_ciphertext text NOT NULL,
  refresh_token_iv text NOT NULL,
  refresh_token_tag text NOT NULL,
  access_token_expires_at timestamptz NOT NULL,
  refresh_token_expires_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS shopee_tokens_access_expiry_idx
  ON shopee_tokens (access_token_expires_at);
