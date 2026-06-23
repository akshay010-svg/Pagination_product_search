/**
 * @file routes/categories.js
 * @description Express router for the `/api/categories` endpoint.
 *
 * Returns an array of unique categories with their product counts,
 * used by the frontend sidebar / filter dropdown.
 */

const { Router } = require('express');
const pool = require('../config/database');

const router = Router();

/**
 * GET /api/categories
 *
 * @returns {Array<{ category: string, count: number }>}
 */
router.get('/', async (_req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT category, COUNT(*)::int AS count
      FROM products
      GROUP BY category
      ORDER BY category
    `);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
