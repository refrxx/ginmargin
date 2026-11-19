'use strict';

const {
  getShopeeSandboxConfig,
  getEncryptionKey,
} = require('./config');
const { getDb } = require('./db');
const { createShopeeClient } = require('./shopee-client');
const { createTokenStore } = require('./token-store');

function createRuntime(env = process.env, fetchImpl = globalThis.fetch) {
  const config = getShopeeSandboxConfig(env);
  const sql = getDb(env);
  const encryptionKey = getEncryptionKey(env);
  const client = createShopeeClient({ config, fetchImpl });
  const store = createTokenStore({ sql, encryptionKey, client });

  return {
    config,
    exchangeCodeForToken: client.exchangeCodeForToken,
    refreshAccessToken: client.refreshAccessToken,
    saveTokens: store.saveTokens,
    getValidAccessToken: store.getValidAccessToken,
  };
}

module.exports = {
  createRuntime,
};
