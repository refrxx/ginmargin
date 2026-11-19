'use strict';

const { createShopeeSignature } = require('./shopee-signature');
const { assertAuthCode, assertShopId } = require('./validation');

const SANDBOX_HOST = 'https://openplatform.sandbox.test-stable.shopee.sg';
const TOKEN_PATH = '/api/v2/auth/token/get';
const REFRESH_PATH = '/api/v2/auth/access_token/get';

class ShopeeApiError extends Error {
  constructor(code) {
    super(`Shopee API error: ${code}`);
    this.name = 'ShopeeApiError';
    this.code = code;
  }
}

function buildSignedUrl({ host, path, partnerId, partnerKey, timestamp }) {
  const url = new URL(path, host || SANDBOX_HOST);
  url.searchParams.set('partner_id', String(partnerId));
  url.searchParams.set('timestamp', String(timestamp));
  url.searchParams.set(
    'sign',
    createShopeeSignature({ partnerId, partnerKey, timestamp, path }),
  );
  return url.toString();
}

async function requestJson({ fetchImpl, url, body }) {
  let response;
  try {
    response = await fetchImpl(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw new ShopeeApiError('network_error');
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new ShopeeApiError('invalid_response');
  }

  if (!response.ok) {
    throw new ShopeeApiError(
      data && typeof data.error === 'string' && data.error
        ? data.error
        : 'http_error',
    );
  }
  if (data && typeof data.error === 'string' && data.error !== '') {
    throw new ShopeeApiError(data.error);
  }

  return data;
}

function normalizeTokenResponse(data) {
  if (
    !data ||
    typeof data.access_token !== 'string' ||
    data.access_token.length === 0 ||
    typeof data.refresh_token !== 'string' ||
    data.refresh_token.length === 0
  ) {
    throw new ShopeeApiError('invalid_token_response');
  }

  const expireIn = Number(data.expire_in);
  if (!Number.isFinite(expireIn) || expireIn <= 0) {
    throw new ShopeeApiError('invalid_token_response');
  }

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expireIn,
    shopIdList: Array.isArray(data.shop_id_list)
      ? data.shop_id_list.map((shopId) => String(shopId))
      : [],
    requestId: typeof data.request_id === 'string' ? data.request_id : undefined,
  };
}

function createShopeeClient({
  config,
  fetchImpl = globalThis.fetch,
  now = () => Date.now(),
}) {
  if (!config || typeof config !== 'object') {
    throw new TypeError('Shopee config is required');
  }
  if (typeof fetchImpl !== 'function') {
    throw new TypeError('fetch implementation is required');
  }

  async function exchangeCodeForToken({ code, shopId, mainAccountId }) {
    const normalizedCode = assertAuthCode(code);
    const hasShopId = shopId !== undefined && shopId !== null && shopId !== '';
    const hasMainAccountId =
      mainAccountId !== undefined && mainAccountId !== null && mainAccountId !== '';

    if (hasShopId === hasMainAccountId) {
      throw new TypeError('exactly one of shop_id or main_account_id is required');
    }

    const timestamp = Math.floor(now() / 1000);
    const body = {
      code: normalizedCode,
      partner_id: Number(config.partnerId),
    };

    if (hasShopId) {
      body.shop_id = Number(assertShopId(shopId));
    } else {
      body.main_account_id = Number(assertShopId(mainAccountId));
    }

    const url = buildSignedUrl({
      host: config.host,
      path: TOKEN_PATH,
      partnerId: config.partnerId,
      partnerKey: config.partnerKey,
      timestamp,
    });

    const data = await requestJson({ fetchImpl, url, body });
    return normalizeTokenResponse(data);
  }

  async function refreshAccessToken({ refreshToken, shopId }) {
    if (typeof refreshToken !== 'string' || refreshToken.length === 0) {
      throw new TypeError('refresh_token is required');
    }

    const normalizedShopId = assertShopId(shopId);
    const timestamp = Math.floor(now() / 1000);
    const url = buildSignedUrl({
      host: config.host,
      path: REFRESH_PATH,
      partnerId: config.partnerId,
      partnerKey: config.partnerKey,
      timestamp,
    });

    const data = await requestJson({
      fetchImpl,
      url,
      body: {
        refresh_token: refreshToken,
        partner_id: Number(config.partnerId),
        shop_id: Number(normalizedShopId),
      },
    });

    return normalizeTokenResponse(data);
  }

  return {
    exchangeCodeForToken,
    refreshAccessToken,
  };
}

module.exports = {
  SANDBOX_HOST,
  TOKEN_PATH,
  REFRESH_PATH,
  ShopeeApiError,
  buildSignedUrl,
  createShopeeClient,
};
