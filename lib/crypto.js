'use strict';

const crypto = require('node:crypto');

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;
const KEY_LENGTH = 32;
const TAG_LENGTH = 16;

function normalizeEncryptionKey(value) {
  if (Buffer.isBuffer(value)) {
    if (value.length !== KEY_LENGTH) {
      throw new TypeError('TOKEN_ENCRYPTION_KEY must be 32 bytes');
    }
    return value;
  }

  if (typeof value !== 'string' || value.length === 0) {
    throw new TypeError('TOKEN_ENCRYPTION_KEY is required');
  }

  const key = Buffer.from(value, 'base64');
  if (key.length !== KEY_LENGTH) {
    throw new TypeError('TOKEN_ENCRYPTION_KEY must be base64-encoded 32 bytes');
  }
  return key;
}

function encryptSecret(plaintext, encryptionKey) {
  if (typeof plaintext !== 'string' || plaintext.length === 0) {
    throw new TypeError('secret must be a non-empty string');
  }

  const key = normalizeEncryptionKey(encryptionKey);
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return {
    ciphertext: ciphertext.toString('base64'),
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
  };
}

function decryptSecret(encrypted, encryptionKey) {
  if (
    !encrypted ||
    typeof encrypted.ciphertext !== 'string' ||
    typeof encrypted.iv !== 'string' ||
    typeof encrypted.tag !== 'string'
  ) {
    throw new TypeError('encrypted secret is invalid');
  }

  const key = normalizeEncryptionKey(encryptionKey);
  const iv = Buffer.from(encrypted.iv, 'base64');
  const tag = Buffer.from(encrypted.tag, 'base64');
  if (iv.length !== IV_LENGTH || tag.length !== TAG_LENGTH) {
    throw new TypeError('encrypted secret is invalid');
  }

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(encrypted.ciphertext, 'base64')),
    decipher.final(),
  ]);

  return plaintext.toString('utf8');
}

module.exports = {
  normalizeEncryptionKey,
  encryptSecret,
  decryptSecret,
};
