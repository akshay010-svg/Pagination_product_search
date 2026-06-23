/**
 * @file middleware/validateQuery.js
 * @description Request-validation middleware for the product listing endpoint.
 *
 * Sanitises and normalises the three query-string parameters that drive
 * cursor pagination — `limit`, `category`, and `cursor` — so downstream
 * handlers can trust `req.query` without repeating validation logic.
 */

const config = require('../config');

/**
 * Validate and sanitise product-list query parameters.
 *
 * After this middleware runs the following `req.query` values are
 * guaranteed:
 *   - `limit`    {number}      — clamped to [1, maxLimit], default 50
 *   - `category` {string|null} — trimmed string or null
 *   - `cursor`   {string|null} — raw cursor string or null
 *
 * @param {import('express').Request}      req
 * @param {import('express').Response}     res
 * @param {import('express').NextFunction} next
 */
function validateQuery(req, _res, next) {
  const { defaultLimit, maxLimit } = config.pagination;

  // ── limit ────────────────────────────────────────────────────────
  const rawLimit = parseInt(req.query.limit, 10);
  req.query.limit = Number.isNaN(rawLimit)
    ? defaultLimit
    : Math.min(Math.max(rawLimit, 1), maxLimit);

  // ── category ─────────────────────────────────────────────────────
  const rawCategory = req.query.category;
  req.query.category =
    typeof rawCategory === 'string' && rawCategory.trim().length > 0
      ? rawCategory.trim()
      : null;

  // ── cursor ───────────────────────────────────────────────────────
  req.query.cursor = req.query.cursor || null;

  next();
}

module.exports = validateQuery;
