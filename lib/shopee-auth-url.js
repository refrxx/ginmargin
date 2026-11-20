'use strict';

const {
  ALLOWED_REDIRECT_HOSTNAME,
  ALLOWED_REDIRECT_HOSTNAMES,
  assertPartnerId,
  assertPartnerKey,
  assertRedirectUrl,
  assertTimestamp,
} = require('./validation');
const { createShopeeSignature: createSignature } = require('./shopee-signature');

const SANDBOX_HOST = 'https://openplatform.sandbox.test-stable.shopee.sg';
const AUTH_PATH = '/api/v2/shop/auth_partner';

function createShopeeSignature({ partnerId, partnerKey, timestamp }) {
  return createSignature({
    partnerId,
    partnerKey,
    timestamp,
    path: AUTH_PATH,
  });
}

function buildShopeeAuthUrl({
  partnerId,
  partnerKey,
  redirectUrl,
  timestamp = Math.floor(Date.now() / 1000),
}) {
  const normalizedPartnerId = assertPartnerId(partnerId);
  const normalizedPartnerKey = assertPartnerKey(partnerKey);
  const normalizedRedirectUrl = assertRedirectUrl(redirectUrl);
  const normalizedTimestamp = assertTimestamp(timestamp);

  const sign = createShopeeSignature({
    partnerId: normalizedPartnerId,
    partnerKey: normalizedPartnerKey,
    timestamp: normalizedTimestamp,
  });

  const url = new URL(AUTH_PATH, SANDBOX_HOST);
  url.searchParams.set('partner_id', normalizedPartnerId);
  url.searchParams.set('timestamp', String(normalizedTimestamp));
  url.searchParams.set('sign', sign);
  url.searchParams.set('redirect', normalizedRedirectUrl);

  return url.toString();
}

module.exports = {
  SANDBOX_HOST,
  AUTH_PATH,
  ALLOWED_REDIRECT_HOSTNAME,
  ALLOWED_REDIRECT_HOSTNAMES,
  createShopeeSignature,
  buildShopeeAuthUrl,
};
