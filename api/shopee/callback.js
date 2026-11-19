'use strict';

const { createRuntime } = require('../../lib/runtime');
const { createCallbackHandler } = require('../../lib/callback-handler');

function sendConfigurationError(res) {
  res.statusCode = 500;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end('Server configuration error.');
}

module.exports = async function handler(req, res) {
  let runtime;
  try {
    runtime = createRuntime();
  } catch {
    return sendConfigurationError(res);
  }

  return createCallbackHandler(runtime)(req, res);
};
