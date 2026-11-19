'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOTS = ['api', 'lib', 'scripts', 'test'];

function collectJavaScriptFiles(directory) {
  if (!fs.existsSync(directory)) {
    return [];
  }

  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectJavaScriptFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      files.push(fullPath);
    }
  }
  return files;
}

let failed = false;
for (const root of ROOTS) {
  for (const file of collectJavaScriptFiles(path.join(process.cwd(), root))) {
    try {
      execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
    } catch {
      failed = true;
      console.error(`Syntax check failed: ${path.relative(process.cwd(), file)}`);
    }
  }
}

if (failed) {
  process.exitCode = 1;
} else {
  console.log('Syntax check OK.');
}
