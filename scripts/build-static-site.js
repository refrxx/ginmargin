'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');

const STATIC_EXTENSIONS = new Set([
  '.css', '.gif', '.html', '.ico', '.jpeg', '.jpg', '.js', '.png', '.svg', '.webp',
]);

async function buildStaticSite(rootDir = process.cwd(), outputDir = path.join(rootDir, 'public')) {
  const root = path.resolve(rootDir);
  const output = path.resolve(outputDir);
  if (output === root || !output.startsWith(`${root}${path.sep}`)) {
    throw new Error('Static output directory must be a child of the project root.');
  }

  const entries = await fs.readdir(root, { withFileTypes: true });
  const assets = entries
    .filter((entry) => entry.isFile() && STATIC_EXTENSIONS.has(path.extname(entry.name).toLowerCase()))
    .map((entry) => entry.name)
    .sort();

  if (!assets.includes('index.html')) {
    throw new Error('Static build requires a root index.html.');
  }

  await fs.rm(output, { recursive: true, force: true });
  await fs.mkdir(output, { recursive: true });

  for (const asset of assets) {
    await fs.copyFile(path.join(root, asset), path.join(output, asset));
  }

  return assets;
}

module.exports = { buildStaticSite };
