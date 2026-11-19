'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { neon } = require('@neondatabase/serverless');

const { getDatabaseUrl } = require('../lib/config');

async function main() {
  const sql = neon(getDatabaseUrl());
  const migrationPath = path.join(
    __dirname,
    '..',
    'db',
    'migrations',
    '001_shopee_tokens.sql',
  );
  const migration = fs.readFileSync(migrationPath, 'utf8');

  await sql.unsafe(migration);
  console.log('Migration applied.');
}

main().catch(() => {
  console.error('Migration failed. Check DATABASE_URL and the Neon console.');
  process.exitCode = 1;
});
