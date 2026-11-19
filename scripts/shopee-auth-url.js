'use strict';

const fs = require('node:fs');
const path = require('node:path');

const { buildShopeeAuthUrl } = require('../lib/shopee-auth-url');

const OUTPUT_FILE = path.join(__dirname, '..', '.shopee-auth-url.txt');

function readRequired(name) {
  const value = process.env[name];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`${name} belum diisi`);
  }
  return value;
}

try {
  if (process.env.SHOPEE_ENV && process.env.SHOPEE_ENV !== 'sandbox') {
    throw new Error('SHOPEE_ENV must be "sandbox"');
  }

  const url = buildShopeeAuthUrl({
    partnerId: readRequired('SHOPEE_PARTNER_ID'),
    partnerKey: readRequired('SHOPEE_PARTNER_KEY'),
    redirectUrl: readRequired('SHOPEE_REDIRECT_URL'),
  });

  fs.writeFileSync(OUTPUT_FILE, `${url}\n`, {
    encoding: 'utf8',
    mode: 0o600,
  });

  console.log('OK: URL otorisasi ditulis ke .shopee-auth-url.txt');
  console.log('URL berlaku 5 menit. Jangan tempel isi file ke log atau chat.');
} catch (error) {
  console.error(`Gagal membuat URL otorisasi: ${error.message}`);
  process.exitCode = 1;
}
