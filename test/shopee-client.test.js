'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  createShopeeClient,
  ShopeeApiError,
} = require('../lib/shopee-client');

const CONFIG = {
  partnerId: '123456',
  partnerKey: 'test-partner-key',
  host: 'https://openplatform.sandbox.test-stable.shopee.sg',
};

const TOKEN_SIGNATURE =
  '75d068423cee805456d754efcc8bdfedef6f19e761d687ba56e41bfbe5fb42fe';
const REFRESH_SIGNATURE =
  '83550330176caf2224a9a23483c0cda49f9864c91f8bb606518e6149a070aba8';

function jsonResponse(data, ok = true) {
  return {
    ok,
    json: async () => data,
  };
}

function createClient(fetchImpl) {
  return createShopeeClient({
    config: CONFIG,
    fetchImpl,
    now: () => 1700000000000,
  });
}

test('exchangeCodeForToken signs the documented token path and sends shop_id', async () => {
  const calls = [];
  const client = createClient(async (url, options) => {
    calls.push({ url: new URL(url), options });
    return jsonResponse({
      error: '',
      access_token: 'access-fixture',
      refresh_token: 'refresh-fixture',
      expire_in: 14400,
      shop_id_list: [123456789],
    });
  });

  const result = await client.exchangeCodeForToken({
    code: 'code-fixture',
    shopId: '123456789',
  });

  assert.equal(calls.length, 1);
  assert.equal(
    `${calls[0].url.origin}${calls[0].url.pathname}`,
    'https://openplatform.sandbox.test-stable.shopee.sg/api/v2/auth/token/get',
  );
  assert.equal(calls[0].url.searchParams.get('partner_id'), '123456');
  assert.equal(calls[0].url.searchParams.get('timestamp'), '1700000000');
  assert.equal(calls[0].url.searchParams.get('sign'), TOKEN_SIGNATURE);
  assert.equal(calls[0].url.toString().includes(CONFIG.partnerKey), false);
  assert.deepEqual(JSON.parse(calls[0].options.body), {
    code: 'code-fixture',
    partner_id: 123456,
    shop_id: 123456789,
  });
  assert.equal(result.accessToken, 'access-fixture');
  assert.equal(result.refreshToken, 'refresh-fixture');
  assert.equal(result.expireIn, 14400);
  assert.deepEqual(result.shopIdList, ['123456789']);
});

test('exchangeCodeForToken sends main_account_id when provided', async () => {
  let body;
  const client = createClient(async (_url, options) => {
    body = JSON.parse(options.body);
    return jsonResponse({
      error: '',
      access_token: 'access-fixture',
      refresh_token: 'refresh-fixture',
      expire_in: 14400,
      shop_id_list: [111, 222],
    });
  });

  const result = await client.exchangeCodeForToken({
    code: 'code-fixture',
    mainAccountId: '999',
  });

  assert.deepEqual(body, {
    code: 'code-fixture',
    partner_id: 123456,
    main_account_id: 999,
  });
  assert.deepEqual(result.shopIdList, ['111', '222']);
});

test('refreshAccessToken uses the documented refresh path and body', async () => {
  const calls = [];
  const client = createClient(async (url, options) => {
    calls.push({ url: new URL(url), options });
    return jsonResponse({
      error: '',
      access_token: 'new-access-fixture',
      refresh_token: 'new-refresh-fixture',
      expire_in: 14400,
    });
  });

  const result = await client.refreshAccessToken({
    refreshToken: 'refresh-fixture',
    shopId: '123456789',
  });

  assert.equal(
    `${calls[0].url.origin}${calls[0].url.pathname}`,
    'https://openplatform.sandbox.test-stable.shopee.sg/api/v2/auth/access_token/get',
  );
  assert.equal(calls[0].url.searchParams.get('sign'), REFRESH_SIGNATURE);
  assert.deepEqual(JSON.parse(calls[0].options.body), {
    refresh_token: 'refresh-fixture',
    partner_id: 123456,
    shop_id: 123456789,
  });
  assert.equal(result.accessToken, 'new-access-fixture');
  assert.equal(result.refreshToken, 'new-refresh-fixture');
});

test('Shopee error responses are sanitized', async () => {
  const client = createClient(async () =>
    jsonResponse({
      error: 'invalid_code',
      message: 'bad code code-fixture and test-partner-key',
    }),
  );

  await assert.rejects(
    () =>
      client.exchangeCodeForToken({
        code: 'code-fixture',
        shopId: '123456789',
      }),
    (error) => {
      assert.ok(error instanceof ShopeeApiError);
      assert.equal(error.code, 'invalid_code');
      assert.equal(error.message.includes('code-fixture'), false);
      assert.equal(error.message.includes('test-partner-key'), false);
      return true;
    },
  );
});

test('network failures are sanitized', async () => {
  const client = createClient(async () => {
    throw new Error('network code-fixture');
  });

  await assert.rejects(
    () =>
      client.exchangeCodeForToken({
        code: 'code-fixture',
        shopId: '123456789',
      }),
    (error) => {
      assert.equal(error.code, 'network_error');
      assert.equal(error.message.includes('code-fixture'), false);
      return true;
    },
  );
});
