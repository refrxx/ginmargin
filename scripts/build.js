'use strict';

const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { buildStaticSite } = require('./build-static-site');

async function main() {
  const root = process.cwd();
  execFileSync(process.execPath, [path.join(root, 'scripts', 'check-syntax.js')], { stdio: 'inherit' });
  const assets = await buildStaticSite(root);
  console.log(`Static build OK: ${assets.length} root web assets copied to public/.`);
}

main().catch((error) => {
  console.error(`Build failed: ${error.message}`);
  process.exitCode = 1;
});
