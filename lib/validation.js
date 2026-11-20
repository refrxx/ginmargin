'use strict';

const ALLOWED_REDIRECT_HOSTNAMES = Object.freeze([
  'ginmargin.web.id',
  'test.ginmargin.web.id',
]);
const ALLOWED_REDIRECT_HOSTNAME = ALLOWED_REDIRECT_HOSTNAMES[0];
const MAX_PARTNER_ID = 4294967295;
const MAX_INT64 = 9223372036854775807n;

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

function assertTimestamp(value) {
  const timestamp = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(timestamp) || timestamp <= 0) {
    throw new TypeError('timestamp must be a positive integer in seconds');
  }
  return timestamp;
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
  if (parsed.username || parsed.password || parsed.port) {
    throw new TypeError('redirect URL must not contain credentials or a port');
  }
  if (!ALLOWED_REDIRECT_HOSTNAMES.includes(parsed.hostname.toLowerCase())) {
    throw new TypeError(
      `redirect URL domain must be one of: ${ALLOWED_REDIRECT_HOSTNAMES.join(', ')}`,
    );
  }
  return parsed.toString();
}

function assertShopId(value) {
  const shopId = String(value ?? '');
  if (!/^[1-9]\d{0,19}$/.test(shopId) || BigInt(shopId) > MAX_INT64) {
    throw new TypeError('shop_id must be a positive int64');
  }
  return shopId;
}

function assertAuthCode(value) {
  if (
    typeof value !== 'string' ||
    value.length < 8 ||
    value.length > 512 ||
    !/^[\x21-\x7E]+$/.test(value)
  ) {
    throw new TypeError('code is invalid');
  }
  return value;
}

module.exports = {
  ALLOWED_REDIRECT_HOSTNAME,
  ALLOWED_REDIRECT_HOSTNAMES,
  MAX_PARTNER_ID,
  assertPartnerId,
  assertPartnerKey,
  assertTimestamp,
  assertRedirectUrl,
  assertShopId,
  assertAuthCode,
};
