/**
 * @file routes/products.js
 * @description Express router for all `/api/products` endpoints.
 *
 * Routes:
 *   GET  /              — Cursor-paginated product listing with optional
 *                         category filter.
 *   POST /              — Create a single product.
 *   POST /bulk          — Bulk-insert N random products (for testing).
 */

const { Router } = require('express');
const pool = require('../config/database');
const { encodeCursor, decodeCursor } = require('../utils/cursor');
const { buildProductQuery } = require('../utils/queryBuilder');
const validateQuery = require('../middleware/validateQuery');
const { CATEGORIES, ADJECTIVES, NOUNS } = require('../constants/products');

const router = Router();

// ── GET /api/products ──────────────────────────────────────────────────

/**
 * Fetch a page of products with cursor-based pagination.
 *
 * Query params (sanitised by `validateQuery` middleware):
 *   category  – optional category filter
 *   cursor    – opaque cursor from a previous response
 *   limit     – items per page (1-100, default 50)
 *
 * @returns {{ data: object[], nextCursor: string|null, hasMore: boolean }}
 */
router.get('/', validateQuery, async (req, res, next) => {
  try {
    const { category, cursor, limit } = req.query;
    const cursorData = cursor ? decodeCursor(cursor) : null;

    const { text, params } = buildProductQuery({ category, cursorData, limit });
    const { rows } = await pool.query(text, params);

    const hasMore = rows.length > limit;
    const data = hasMore ? rows.slice(0, limit) : rows;

    let nextCursor = null;
    if (hasMore && data.length > 0) {
      const lastRow = data[data.length - 1];
      nextCursor = encodeCursor(lastRow.created_at, lastRow.id);
    }

    res.json({ data, nextCursor, hasMore });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/products ─────────────────────────────────────────────────

/**
 * Create a single product.
 *
 * @body {{ name: string, category: string, price: number }}
 */
router.post('/', async (req, res, next) => {
  try {
    const { name, category, price } = req.body;

    if (!name || !category || !price) {
      return res.status(400).json({ error: 'name, category, and price are required' });
    }

    const { rows } = await pool.query(
      `INSERT INTO products (name, category, price, created_at, updated_at)
       VALUES ($1, $2, $3, NOW(), NOW())
       RETURNING *`,
      [name, category, parseFloat(price)]
    );

    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// ── POST /api/products/bulk ────────────────────────────────────────────

/**
 * Bulk-insert N randomly generated products (for testing pagination).
 *
 * @body {{ count?: number }} — defaults to 50, max 500
 */
router.post('/bulk', async (req, res, next) => {
  try {
    const count = parseInt(req.body.count, 10) || 50;

    if (count <= 0 || count > 500) {
      return res.status(400).json({ error: 'Count must be between 1 and 500' });
    }

    const names = new Array(count);
    const categories = new Array(count);
    const prices = new Array(count);
    const createdAts = new Array(count);
    const updatedAts = new Array(count);

    const now = new Date().toISOString();
    const randId = Math.floor(Math.random() * 1000000);

    for (let i = 0; i < count; i++) {
      const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
      const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
      const cat = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];

      names[i] = `Simulated ${adj} ${noun} ${randId}-${i + 1}`;
      categories[i] = cat;
      prices[i] = parseFloat((Math.random() * 999 + 1).toFixed(2));
      createdAts[i] = now;
      updatedAts[i] = now;
    }

    await pool.query(
      `INSERT INTO products (name, category, price, created_at, updated_at)
       SELECT * FROM UNNEST(
         $1::text[],
         $2::text[],
         $3::decimal[],
         $4::timestamptz[],
         $5::timestamptz[]
       )`,
      [names, categories, prices, createdAts, updatedAts]
    );

    res.status(201).json({ message: `Successfully inserted ${count} products.` });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
