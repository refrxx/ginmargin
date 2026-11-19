'use strict';

const {
  assertPartnerId,
  assertPartnerKey,
  assertRedirectUrl,
} = require('./validation');
const { normalizeEncryptionKey } = require('./crypto');

const SANDBOX_HOST = 'https://openplatform.sandbox.test-stable.shopee.sg';

function getShopeeSandboxConfig(env = process.env) {
  if (env.SHOPEE_ENV !== 'sandbox') {
    throw new Error('SHOPEE_ENV must be "sandbox"');
  }

  return {
    host: SANDBOX_HOST,
    partnerId: assertPartnerId(env.SHOPEE_PARTNER_ID),
    partnerKey: assertPartnerKey(env.SHOPEE_PARTNER_KEY),
    redirectUrl: assertRedirectUrl(env.SHOPEE_REDIRECT_URL),
  };
}

function getDatabaseUrl(env = process.env) {
  const value = env.DATABASE_URL;
  if (typeof value !== 'string' || !/^postgres(ql)?:\/\//i.test(value)) {
    throw new Error('DATABASE_URL must be a Postgres connection string');
  }
  return value;
}

function getEncryptionKey(env = process.env) {
  return normalizeEncryptionKey(env.TOKEN_ENCRYPTION_KEY);
}

module.exports = {
  SANDBOX_HOST,
  getShopeeSandboxConfig,
  getDatabaseUrl,
  getEncryptionKey,
};
