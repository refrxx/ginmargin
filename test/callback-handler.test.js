'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  createCallbackHandler,
  parseCallbackQuery,
} = require('../lib/callback-handler');

function createRes() {
  return {
    statusCode: 0,
    headers: {},
    body: '',
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
    },
    end(body) {
      this.body = body || '';
    },
  };
}

test('parseCallbackQuery accepts a shop callback', () => {
  assert.deepEqual(
    parseCallbackQuery('/api/shopee/callback?code=code-fixture&shop_id=123456789'),
    {
      code: 'code-fixture',
      shopId: '123456789',
      mainAccountId: undefined,
    },
  );
});

test('parseCallbackQuery accepts a main account callback', () => {
  assert.deepEqual(
    parseCallbackQuery(
      '/api/shopee/callback?code=code-fixture&main_account_id=999',
    ),
    {
      code: 'code-fixture',
      shopId: undefined,
      mainAccountId: '999',
    },
  );
});

test('parseCallbackQuery rejects incomplete or ambiguous input', () => {
  assert.throws(() => parseCallbackQuery('/api/shopee/callback?shop_id=1'), /code/i);
  assert.throws(
    () => parseCallbackQuery('/api/shopee/callback?code=code-fixture'),
    /shop_id|main_account_id/i,
  );
  assert.throws(
    () =>
      parseCallbackQuery(
        '/api/shopee/callback?code=code-fixture&shop_id=1&main_account_id=2',
      ),
    /shop_id|main_account_id/i,
  );
  assert.throws(
    () =>
      parseCallbackQuery(
        '/api/shopee/callback?code=code-fixture&code=code-fixture-2&shop_id=1',
      ),
    /code/i,
  );
});

test('handler rejects non-GET requests without exchanging the code', async () => {
  let exchanged = false;
  const handler = createCallbackHandler({
    exchangeCodeForToken: async () => {
      exchanged = true;
    },
    saveTokens: async () => {},
  });
  const res = createRes();

  await handler(
    {
      method: 'POST',
      url: '/api/shopee/callback?code=code-fixture&shop_id=123456789',
    },
    res,
  );

  assert.equal(res.statusCode, 405);
  assert.equal(exchanged, false);
});

test('handler rejects incomplete callbacks without exchanging the code', async () => {
  let exchanged = false;
  const handler = createCallbackHandler({
    exchangeCodeForToken: async () => {
      exchanged = true;
    },
    saveTokens: async () => {},
  });
  const res = createRes();

  await handler({ method: 'GET', url: '/api/shopee/callback?code=code-fixture' }, res);

  assert.equal(res.statusCode, 400);
  assert.equal(exchanged, false);
});

test('successful callback saves tokens and returns only a safe status', async () => {
  const calls = { exchange: null, saves: [] };
  const handler = createCallbackHandler({
    exchangeCodeForToken: async (params) => {
      calls.exchange = params;
      return {
        accessToken: 'access-fixture',
        refreshToken: 'refresh-fixture',
        expireIn: 14400,
        shopIdList: ['123456789'],
      };
    },
    saveTokens: async (args) => {
      calls.saves.push(args);
    },
  });
  const res = createRes();

  await handler(
    {
      method: 'GET',
      url: '/api/shopee/callback?code=code-fixture&shop_id=123456789',
    },
    res,
  );

  assert.equal(res.statusCode, 200);
  assert.deepEqual(calls.exchange, {
    code: 'code-fixture',
    shopId: '123456789',
    mainAccountId: undefined,
  });
  assert.equal(calls.saves.length, 1);
  assert.equal(calls.saves[0].shopId, '123456789');
  assert.equal(calls.saves[0].accessToken, 'access-fixture');
  assert.equal(res.body.includes('code-fixture'), false);
  assert.equal(res.body.includes('access-fixture'), false);
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('main account callback saves every returned shop', async () => {
  const saves = [];
  const handler = createCallbackHandler({
    exchangeCodeForToken: async () => ({
      accessToken: 'access-fixture',
      refreshToken: 'refresh-fixture',
      expireIn: 14400,
      shopIdList: ['111', '222'],
    }),
    saveTokens: async (args) => {
      saves.push(args);
    },
  });
  const res = createRes();

  await handler(
    {
      method: 'GET',
      url: '/api/shopee/callback?code=code-fixture&main_account_id=999',
    },
    res,
  );

  assert.equal(res.statusCode, 200);
  assert.deepEqual(
    saves.map((item) => item.shopId),
    ['111', '222'],
  );
});

test('exchange failure returns a generic error without secrets', async () => {
  const handler = createCallbackHandler({
    exchangeCodeForToken: async () => {
      throw new Error('upstream code-fixture access-fixture');
    },
    saveTokens: async () => {},
  });
  const res = createRes();

  await handler(
    {
      method: 'GET',
      url: '/api/shopee/callback?code=code-fixture&shop_id=123456789',
    },
    res,
  );

  assert.equal(res.statusCode, 502);
  assert.equal(res.body.includes('code-fixture'), false);
  assert.equal(res.body.includes('access-fixture'), false);
});
