/**
 * @file routes/stats.js
 * @description Express router for the `/api/stats` endpoint.
 *
 * Returns aggregate statistics (currently just the total product count)
 * used by the frontend header.
 */

const { Router } = require('express');
const pool = require('../config/database');

const router = Router();

/**
 * GET /api/stats
 *
 * @returns {{ total: number }}
 */
router.get('/', async (_req, res, next) => {
  try {
    const { rows } = await pool.query('SELECT COUNT(*)::int AS total FROM products');
    res.json({ total: rows[0].total });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
