'use strict';

const crypto = require('node:crypto');

const {
  assertPartnerId,
  assertPartnerKey,
  assertTimestamp,
} = require('./validation');

function createShopeeSignature({ partnerId, partnerKey, timestamp, path }) {
  if (typeof path !== 'string' || !path.startsWith('/api/v2/')) {
    throw new TypeError('API path must start with /api/v2/');
  }

  const baseString = `${assertPartnerId(partnerId)}${path}${assertTimestamp(timestamp)}`;
  return crypto
    .createHmac('sha256', assertPartnerKey(partnerKey))
    .update(baseString, 'utf8')
    .digest('hex');
}

module.exports = {
  createShopeeSignature,
};
