'use strict';

const { neon } = require('@neondatabase/serverless');
const { getDatabaseUrl } = require('./config');

function getDb(env = process.env) {
  return neon(getDatabaseUrl(env));
}

module.exports = {
  getDb,
};
