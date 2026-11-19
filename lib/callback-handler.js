'use strict';

const { assertAuthCode, assertShopId } = require('./validation');

const SUCCESS_MESSAGE = 'Authorized. You can close this window.';
const INVALID_MESSAGE = 'Invalid authorization callback.';
const FAILURE_MESSAGE = 'Authorization failed. Please try again.';

function sendHtml(res, statusCode, message) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'none'; style-src 'unsafe-inline'",
  );
  res.end(
    `<!doctype html><html lang="en"><head><meta charset="utf-8">` +
      `<title>Shopee authorization</title></head><body><p>${message}</p></body></html>`,
  );
}

function parseCallbackQuery(rawUrl) {
  const url = new URL(rawUrl, 'https://ginmargin.web.id');
  const codes = url.searchParams.getAll('code');
  if (codes.length !== 1) {
    throw new TypeError('code must appear exactly once');
  }

  const shopIds = url.searchParams.getAll('shop_id');
  const mainAccountIds = url.searchParams.getAll('main_account_id');
  if (shopIds.length + mainAccountIds.length !== 1) {
    throw new TypeError('exactly one of shop_id or main_account_id is required');
  }

  return {
    code: assertAuthCode(codes[0]),
    shopId: shopIds.length === 1 ? assertShopId(shopIds[0]) : undefined,
    mainAccountId:
      mainAccountIds.length === 1 ? assertShopId(mainAccountIds[0]) : undefined,
  };
}

function createCallbackHandler({ exchangeCodeForToken, saveTokens }) {
  if (typeof exchangeCodeForToken !== 'function') {
    throw new TypeError('exchangeCodeForToken is required');
  }
  if (typeof saveTokens !== 'function') {
    throw new TypeError('saveTokens is required');
  }

  return async function handler(req, res) {
    if (req.method !== 'GET') {
      return sendHtml(res, 405, 'Method not allowed.');
    }

    let params;
    try {
      params = parseCallbackQuery(req.url);
    } catch {
      return sendHtml(res, 400, INVALID_MESSAGE);
    }

    try {
      const result = await exchangeCodeForToken(params);
      const shopIds =
        Array.isArray(result.shopIdList) && result.shopIdList.length > 0
          ? result.shopIdList
          : params.shopId
            ? [params.shopId]
            : [];

      if (shopIds.length === 0) {
        throw new Error('no shop returned by authorization');
      }

      for (const shopId of shopIds) {
        await saveTokens({
          shopId,
          accessToken: result.accessToken,
          refreshToken: result.refreshToken,
          expireIn: result.expireIn,
        });
      }

      return sendHtml(res, 200, SUCCESS_MESSAGE);
    } catch {
      return sendHtml(res, 502, FAILURE_MESSAGE);
    }
  };
}

module.exports = {
  createCallbackHandler,
  parseCallbackQuery,
};
