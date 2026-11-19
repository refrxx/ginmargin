'use strict';

const { encryptSecret, decryptSecret } = require('./crypto');
const { assertShopId } = require('./validation');

const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

class TokenNotFoundError extends Error {
  constructor() {
    super('shop token not found');
    this.name = 'TokenNotFoundError';
  }
}

class RefreshTokenExpiredError extends Error {
  constructor() {
    super('refresh token expired');
    this.name = 'RefreshTokenExpiredError';
  }
}

function createTokenStore({
  sql,
  encryptionKey,
  client,
  now = () => Date.now(),
  refreshSkewMs = 60_000,
}) {
  if (typeof sql !== 'function') {
    throw new TypeError('sql client is required');
  }
  if (!client || typeof client.refreshAccessToken !== 'function') {
    throw new TypeError('Shopee client is required');
  }

  async function saveTokens({ shopId, accessToken, refreshToken, expireIn }) {
    const normalizedShopId = assertShopId(shopId);
    if (typeof accessToken !== 'string' || accessToken.length === 0) {
      throw new TypeError('access_token is required');
    }
    if (typeof refreshToken !== 'string' || refreshToken.length === 0) {
      throw new TypeError('refresh_token is required');
    }

    const expireSeconds = Number(expireIn);
    if (!Number.isFinite(expireSeconds) || expireSeconds <= 0) {
      throw new TypeError('expire_in must be a positive number');
    }

    const access = encryptSecret(accessToken, encryptionKey);
    const refresh = encryptSecret(refreshToken, encryptionKey);
    const nowMs = now();
    const accessExpiresAt = new Date(nowMs + expireSeconds * 1000);
    const refreshExpiresAt = new Date(nowMs + REFRESH_TOKEN_TTL_MS);

    await sql`
      INSERT INTO shopee_tokens (
        shop_id,
        access_token_ciphertext,
        access_token_iv,
        access_token_tag,
        refresh_token_ciphertext,
        refresh_token_iv,
        refresh_token_tag,
        access_token_expires_at,
        refresh_token_expires_at,
        updated_at
      ) VALUES (
        ${normalizedShopId},
        ${access.ciphertext},
        ${access.iv},
        ${access.tag},
        ${refresh.ciphertext},
        ${refresh.iv},
        ${refresh.tag},
        ${accessExpiresAt},
        ${refreshExpiresAt},
        now()
      )
      ON CONFLICT (shop_id) DO UPDATE SET
        access_token_ciphertext = EXCLUDED.access_token_ciphertext,
        access_token_iv = EXCLUDED.access_token_iv,
        access_token_tag = EXCLUDED.access_token_tag,
        refresh_token_ciphertext = EXCLUDED.refresh_token_ciphertext,
        refresh_token_iv = EXCLUDED.refresh_token_iv,
        refresh_token_tag = EXCLUDED.refresh_token_tag,
        access_token_expires_at = EXCLUDED.access_token_expires_at,
        refresh_token_expires_at = EXCLUDED.refresh_token_expires_at,
        updated_at = now()
    `;
  }

  async function getValidAccessToken(shopId) {
    const normalizedShopId = assertShopId(shopId);
    const rows = await sql`
      SELECT
        shop_id,
        access_token_ciphertext,
        access_token_iv,
        access_token_tag,
        refresh_token_ciphertext,
        refresh_token_iv,
        refresh_token_tag,
        access_token_expires_at,
        refresh_token_expires_at
      FROM shopee_tokens
      WHERE shop_id = ${normalizedShopId}
      LIMIT 1
    `;

    const row = rows && rows[0];
    if (!row) {
      throw new TokenNotFoundError();
    }

    const nowMs = now();
    const accessExpiresAt = new Date(row.access_token_expires_at).getTime();
    if (accessExpiresAt > nowMs + refreshSkewMs) {
      return decryptSecret(
        {
          ciphertext: row.access_token_ciphertext,
          iv: row.access_token_iv,
          tag: row.access_token_tag,
        },
        encryptionKey,
      );
    }

    const refreshExpiresAt = new Date(row.refresh_token_expires_at).getTime();
    if (refreshExpiresAt <= nowMs) {
      throw new RefreshTokenExpiredError();
    }

    const refreshToken = decryptSecret(
      {
        ciphertext: row.refresh_token_ciphertext,
        iv: row.refresh_token_iv,
        tag: row.refresh_token_tag,
      },
      encryptionKey,
    );

    const refreshed = await client.refreshAccessToken({
      refreshToken,
      shopId: normalizedShopId,
    });

    await saveTokens({
      shopId: normalizedShopId,
      accessToken: refreshed.accessToken,
      refreshToken: refreshed.refreshToken,
      expireIn: refreshed.expireIn,
    });

    return refreshed.accessToken;
  }

  return {
    saveTokens,
    getValidAccessToken,
  };
}

module.exports = {
  REFRESH_TOKEN_TTL_MS,
  TokenNotFoundError,
  RefreshTokenExpiredError,
  createTokenStore,
};
