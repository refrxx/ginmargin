'use strict';

const crypto = require('node:crypto');

const SANDBOX_HOST = 'https://openplatform.sandbox.test-stable.shopee.sg';
const AUTH_PATH = '/api/v2/shop/auth_partner';
const ALLOWED_REDIRECT_HOSTNAME = 'ginmargin.web.id';
const MAX_PARTNER_ID = 4294967295;

function assertPartnerId(value) {
  const partnerId = String(value ?? '');
  if (!/^[1-9]\d*$/.test(partnerId) || Number(partnerId) > MAX_PARTNER_ID) {
    throw new TypeError('partner_id must be a positive uint32');
  }
  return partnerId;
}

function assertPartnerKey(value) {
  if (typeof value !== 'string' || value.length === 0) {
    throw new TypeError('partner key must be a non-empty string');
  }
  return value;
}

function assertRedirectUrl(value) {
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new TypeError('redirect URL must be an absolute https URL');
  }
  if (parsed.protocol !== 'https:') {
    throw new TypeError('redirect URL must use https');
  }
  if (parsed.hostname.toLowerCase() !== ALLOWED_REDIRECT_HOSTNAME) {
    throw new TypeError(`redirect URL domain must be ${ALLOWED_REDIRECT_HOSTNAME}`);
  }
  return parsed.toString();
}

function assertTimestamp(value) {
  const timestamp = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(timestamp) || timestamp <= 0) {
    throw new TypeError('timestamp must be a positive integer in seconds');
  }
  return timestamp;
}

function createShopeeSignature({ partnerId, partnerKey, timestamp }) {
  const normalizedPartnerId = assertPartnerId(partnerId);
  const normalizedPartnerKey = assertPartnerKey(partnerKey);
  const normalizedTimestamp = assertTimestamp(timestamp);

  const baseString = `${normalizedPartnerId}${AUTH_PATH}${normalizedTimestamp}`;
  return crypto
    .createHmac('sha256', normalizedPartnerKey)
    .update(baseString, 'utf8')
    .digest('hex');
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
  createShopeeSignature,
  buildShopeeAuthUrl,
};
