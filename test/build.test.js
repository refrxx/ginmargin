'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { buildStaticSite } = require('../scripts/build-static-site');

test('buildStaticSite copies root web assets into public and excludes server files', async (t) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'ginmargin-build-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));

  await fs.writeFile(path.join(root, 'index.html'), '<h1>home</h1>');
  await fs.writeFile(path.join(root, 'hargajual.html'), '<h1>price</h1>');
  await fs.writeFile(path.join(root, 'style.css'), 'body {}');
  await fs.writeFile(path.join(root, 'script.js'), 'console.log("site");');
  await fs.writeFile(path.join(root, 'logo.png'), 'image-bytes');
  await fs.writeFile(path.join(root, 'README.md'), 'private project notes');
  await fs.writeFile(path.join(root, '.env.example'), 'SHOPEE_PARTNER_KEY=placeholder');
  await fs.mkdir(path.join(root, 'api'), { recursive: true });
  await fs.writeFile(path.join(root, 'api', 'callback.js'), 'server handler');
  await fs.mkdir(path.join(root, 'lib'), { recursive: true });
  await fs.writeFile(path.join(root, 'lib', 'token-store.js'), 'server token logic');

  const result = await buildStaticSite(root);
  const output = path.join(root, 'public');

  assert.deepEqual(result.sort(), ['hargajual.html', 'index.html', 'logo.png', 'script.js', 'style.css'].sort());
  assert.equal(await fs.readFile(path.join(output, 'index.html'), 'utf8'), '<h1>home</h1>');
  assert.equal(await fs.readFile(path.join(output, 'hargajual.html'), 'utf8'), '<h1>price</h1>');
  await assert.rejects(fs.access(path.join(output, 'README.md')));
  await assert.rejects(fs.access(path.join(output, '.env.example')));
  await assert.rejects(fs.access(path.join(output, 'api')));
  await assert.rejects(fs.access(path.join(output, 'lib')));
});

test('buildStaticSite fails clearly when the site has no root index.html', async (t) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'ginmargin-empty-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));

  await fs.writeFile(path.join(root, 'about.html'), '<h1>about</h1>');
  await assert.rejects(buildStaticSite(root), /root index\.html/);
});
