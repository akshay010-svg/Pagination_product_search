/**
 * @file config/database.js
 * @description PostgreSQL connection pool.
 *
 * Creates and exports a `pg.Pool` instance configured for Neon serverless.
 * The pool is shared across the entire application — import this module
 * wherever you need to run queries.
 */

const { Pool } = require('pg');
const config = require('./index');

const pool = new Pool({
  connectionString: config.databaseUrl,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
  process.exit(-1);
});

module.exports = pool;
