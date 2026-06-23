/**
 * @file config/index.js
 * @description Central configuration module.
 *
 * Loads environment variables from `.env` and exports all application-wide
 * settings — server port, database connection URL, and pagination defaults —
 * as a single frozen object so config is consistent across the codebase.
 */

require('dotenv').config();

/** @type {Readonly<{port: number, databaseUrl: string, pagination: {defaultLimit: number, maxLimit: number}}>} */
const config = Object.freeze({
  port: parseInt(process.env.PORT, 10) || 3000,
  databaseUrl: process.env.DATABASE_URL,

  /** Pagination guard-rails applied in validateQuery middleware */
  pagination: {
    defaultLimit: 50,
    maxLimit: 100,
  },
});

module.exports = config;
