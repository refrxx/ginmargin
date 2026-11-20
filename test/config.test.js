'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');

const {
  getShopeeSandboxConfig,
  getDatabaseUrl,
  getEncryptionKey,
} = require('../lib/config');

const BASE_ENV = {
  SHOPEE_ENV: 'sandbox',
  SHOPEE_PARTNER_ID: '123456',
  SHOPEE_PARTNER_KEY: 'test-partner-key',
  SHOPEE_REDIRECT_URL: 'https://ginmargin.web.id/api/shopee/callback',
};

test('sandbox config is accepted and uses the sandbox host', () => {
  const config = getShopeeSandboxConfig(BASE_ENV);

  assert.equal(config.partnerId, '123456');
  assert.equal(config.partnerKey, 'test-partner-key');
  assert.equal(
    config.host,
    'https://openplatform.sandbox.test-stable.shopee.sg',
  );
});

test('non-sandbox environments are refused', () => {
  assert.throws(
    () => getShopeeSandboxConfig({ ...BASE_ENV, SHOPEE_ENV: 'production' }),
    /sandbox/i,
  );
});

test('redirect URL must stay on the registered domain', () => {
  assert.throws(
    () =>
      getShopeeSandboxConfig({
        ...BASE_ENV,
        SHOPEE_REDIRECT_URL: 'https://evil.example/api/shopee/callback',
      }),
    /domain/i,
  );
});

test('redirect URL accepts the test subdomain', () => {
  const config = getShopeeSandboxConfig({
    ...BASE_ENV,
    SHOPEE_REDIRECT_URL: 'https://test.ginmargin.web.id/api/shopee/callback',
  });

  assert.equal(
    config.redirectUrl,
    'https://test.ginmargin.web.id/api/shopee/callback',
  );
});

test('other subdomains are still refused', () => {
  assert.throws(
    () =>
      getShopeeSandboxConfig({
        ...BASE_ENV,
        SHOPEE_REDIRECT_URL:
          'https://preview.ginmargin.web.id/api/shopee/callback',
      }),
    /domain/i,
  );
});

test('database URL must be a Postgres connection string', () => {
  assert.equal(
    getDatabaseUrl({
      DATABASE_URL: 'postgresql://user:pass@example.test/db',
    }),
    'postgresql://user:pass@example.test/db',
  );
  assert.throws(() => getDatabaseUrl({ DATABASE_URL: '' }), /DATABASE_URL/i);
  assert.throws(
    () => getDatabaseUrl({ DATABASE_URL: 'mysql://example.test/db' }),
    /DATABASE_URL/i,
  );
});

test('encryption key is loaded from a base64 32-byte env value', () => {
  const key = crypto.randomBytes(32).toString('base64');
  assert.equal(getEncryptionKey({ TOKEN_ENCRYPTION_KEY: key }).length, 32);
  assert.throws(
    () => getEncryptionKey({ TOKEN_ENCRYPTION_KEY: 'short' }),
    /32 bytes/i,
  );
});
