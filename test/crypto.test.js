'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');

const {
  encryptSecret,
  decryptSecret,
  normalizeEncryptionKey,
} = require('../lib/crypto');

const KEY = crypto.randomBytes(32);

test('AES-256-GCM encrypts and decrypts a token', () => {
  const plaintext = 'access-token-fixture';
  const encrypted = encryptSecret(plaintext, KEY);

  assert.equal(typeof encrypted.ciphertext, 'string');
  assert.equal(encrypted.ciphertext.includes(plaintext), false);
  assert.equal(decryptSecret(encrypted, KEY), plaintext);
});

test('tampered authentication tag is rejected', () => {
  const encrypted = encryptSecret('access-token-fixture', KEY);
  const tag = Buffer.from(encrypted.tag, 'base64');
  tag[0] ^= 1;

  assert.throws(() =>
    decryptSecret({ ...encrypted, tag: tag.toString('base64') }, KEY),
  );
});

test('wrong encryption key is rejected', () => {
  const encrypted = encryptSecret('access-token-fixture', KEY);

  assert.throws(() => decryptSecret(encrypted, crypto.randomBytes(32)));
});

test('encryption key must be base64-encoded 32 bytes', () => {
  const valid = crypto.randomBytes(32).toString('base64');
  assert.equal(normalizeEncryptionKey(valid).length, 32);

  assert.throws(() => normalizeEncryptionKey('not-a-valid-key'), /32 bytes/i);
  assert.throws(
    () => normalizeEncryptionKey(crypto.randomBytes(16).toString('base64')),
    /32 bytes/i,
  );
});
