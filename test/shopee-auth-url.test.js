'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  createShopeeSignature,
  buildShopeeAuthUrl,
} = require('../lib/shopee-auth-url');

const EXPECTED_SIGNATURE =
  'cf285c1fa6f988838a5f051a716736354a8941a3a560fc4836d32d31c98be106';

const FIXTURE = {
  partnerId: 123456,
  partnerKey: 'test-partner-key',
  redirectUrl: 'https://ginmargin.web.id/api/shopee/callback',
  timestamp: 1700000000,
};

test('signature is HMAC-SHA256 over partner_id + auth path + timestamp', () => {
  assert.equal(createShopeeSignature(FIXTURE), EXPECTED_SIGNATURE);
});

test('authorization URL uses sandbox legacy signed endpoint and expected params', () => {
  const url = new URL(buildShopeeAuthUrl(FIXTURE));

  assert.equal(
    `${url.origin}${url.pathname}`,
    'https://openplatform.sandbox.test-stable.shopee.sg/api/v2/shop/auth_partner',
  );
  assert.deepEqual([...url.searchParams.keys()], [
    'partner_id',
    'timestamp',
    'sign',
    'redirect',
  ]);
  assert.equal(url.searchParams.get('partner_id'), '123456');
  assert.equal(url.searchParams.get('timestamp'), '1700000000');
  assert.equal(url.searchParams.get('sign'), EXPECTED_SIGNATURE);
  assert.equal(
    url.searchParams.get('redirect'),
    'https://ginmargin.web.id/api/shopee/callback',
  );
});

test('authorization URL accepts the test subdomain', () => {
  const redirectUrl = 'https://test.ginmargin.web.id/api/shopee/callback';
  const url = new URL(buildShopeeAuthUrl({ ...FIXTURE, redirectUrl }));

  assert.equal(url.searchParams.get('redirect'), redirectUrl);
  assert.equal(url.searchParams.get('sign'), EXPECTED_SIGNATURE);
});

test('authorization URL never contains the partner key', () => {
  const url = buildShopeeAuthUrl(FIXTURE);
  assert.equal(url.includes(FIXTURE.partnerKey), false);
});

test('invalid inputs are rejected before a URL is produced', () => {
  assert.throws(
    () => buildShopeeAuthUrl({ ...FIXTURE, partnerId: 0 }),
    /partner_id/i,
  );
  assert.throws(
    () => buildShopeeAuthUrl({ ...FIXTURE, partnerKey: '' }),
    /partner key/i,
  );
  assert.throws(
    () =>
      buildShopeeAuthUrl({
        ...FIXTURE,
        redirectUrl: 'http://ginmargin.web.id/api/shopee/callback',
      }),
    /https/i,
  );
  assert.throws(
    () =>
      buildShopeeAuthUrl({
        ...FIXTURE,
        redirectUrl: 'https://evil.example/callback',
      }),
    /domain/i,
  );
  assert.throws(
    () => buildShopeeAuthUrl({ ...FIXTURE, timestamp: 1.5 }),
    /timestamp/i,
  );
});

test('timestamp defaults to current Unix seconds', () => {
  const before = Math.floor(Date.now() / 1000);
  const url = new URL(buildShopeeAuthUrl({ ...FIXTURE, timestamp: undefined }));
  const after = Math.floor(Date.now() / 1000);
  const timestamp = Number(url.searchParams.get('timestamp'));

  assert.ok(timestamp >= before && timestamp <= after);
});
