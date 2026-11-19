'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');

const { encryptSecret } = require('../lib/crypto');
const {
  createTokenStore,
  TokenNotFoundError,
  RefreshTokenExpiredError,
} = require('../lib/token-store');

const NOW = 1700000000000;
const KEY = crypto.randomBytes(32);

function createFakeSql({ selectRows = [], onQuery } = {}) {
  return async function sql(strings, ...values) {
    const text = strings.join('?').replace(/\s+/g, ' ').trim();
    if (onQuery) onQuery(text, values);
    if (/^SELECT /i.test(text)) {
      return selectRows;
    }
    return [];
  };
}

function encryptedRow() {
  const access = encryptSecret('access-fixture', KEY);
  const refresh = encryptSecret('refresh-fixture', KEY);

  return {
    shop_id: '123456789',
    access_token_ciphertext: access.ciphertext,
    access_token_iv: access.iv,
    access_token_tag: access.tag,
    refresh_token_ciphertext: refresh.ciphertext,
    refresh_token_iv: refresh.iv,
    refresh_token_tag: refresh.tag,
    access_token_expires_at: new Date(NOW + 60 * 60 * 1000),
    refresh_token_expires_at: new Date(NOW + 30 * 24 * 60 * 60 * 1000),
  };
}

test('saveTokens encrypts both tokens before writing to Postgres', async () => {
  const queries = [];
  const store = createTokenStore({
    sql: createFakeSql({ onQuery: (text, values) => queries.push({ text, values }) }),
    encryptionKey: KEY,
    client: { refreshAccessToken: async () => assert.fail('must not refresh') },
    now: () => NOW,
  });

  await store.saveTokens({
    shopId: '123456789',
    accessToken: 'access-fixture',
    refreshToken: 'refresh-fixture',
    expireIn: 14400,
  });

  assert.equal(queries.length, 1);
  assert.match(queries[0].text, /INSERT INTO shopee_tokens/);
  assert.equal(queries[0].values.includes('access-fixture'), false);
  assert.equal(queries[0].values.includes('refresh-fixture'), false);
});

test('getValidAccessToken decrypts an unexpired access token', async () => {
  const store = createTokenStore({
    sql: createFakeSql({ selectRows: [encryptedRow()] }),
    encryptionKey: KEY,
    client: { refreshAccessToken: async () => assert.fail('must not refresh') },
    now: () => NOW,
  });

  assert.equal(await store.getValidAccessToken('123456789'), 'access-fixture');
});

test('expired access token is refreshed and the new token is saved', async () => {
  const row = encryptedRow();
  row.access_token_expires_at = new Date(NOW - 1000);

  let refreshArgs;
  const queries = [];
  const store = createTokenStore({
    sql: createFakeSql({
      selectRows: [row],
      onQuery: (text, values) => queries.push({ text, values }),
    }),
    encryptionKey: KEY,
    client: {
      refreshAccessToken: async (args) => {
        refreshArgs = args;
        return {
          accessToken: 'new-access-fixture',
          refreshToken: 'new-refresh-fixture',
          expireIn: 14400,
        };
      },
    },
    now: () => NOW,
  });

  assert.equal(await store.getValidAccessToken('123456789'), 'new-access-fixture');
  assert.equal(refreshArgs.refreshToken, 'refresh-fixture');
  assert.equal(refreshArgs.shopId, '123456789');
  assert.equal(
    queries.some((query) => /INSERT INTO shopee_tokens/.test(query.text)),
    true,
  );
});

test('expired refresh token is rejected without calling Shopee', async () => {
  const row = encryptedRow();
  row.access_token_expires_at = new Date(NOW - 1000);
  row.refresh_token_expires_at = new Date(NOW - 1000);

  const store = createTokenStore({
    sql: createFakeSql({ selectRows: [row] }),
    encryptionKey: KEY,
    client: { refreshAccessToken: async () => assert.fail('must not refresh') },
    now: () => NOW,
  });

  await assert.rejects(
    () => store.getValidAccessToken('123456789'),
    RefreshTokenExpiredError,
  );
});

test('missing shop token row is reported without leaking data', async () => {
  const store = createTokenStore({
    sql: createFakeSql({ selectRows: [] }),
    encryptionKey: KEY,
    client: { refreshAccessToken: async () => assert.fail('must not refresh') },
    now: () => NOW,
  });

  await assert.rejects(
    () => store.getValidAccessToken('123456789'),
    TokenNotFoundError,
  );
});
