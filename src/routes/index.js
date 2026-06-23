/**
 * @file routes/index.js
 * @description Route aggregator — mounts every sub-router under its
 * URL prefix.
 *
 * Adding a new resource is a two-step process:
 *   1. Create `routes/<resource>.js` with a Router.
 *   2. Mount it here with `router.use('/api/<resource>', …)`.
 */

const { Router } = require('express');

const productsRouter = require('./products');
const categoriesRouter = require('./categories');
const statsRouter = require('./stats');

const router = Router();

router.use('/api/products', productsRouter);
router.use('/api/categories', categoriesRouter);
router.use('/api/stats', statsRouter);

module.exports = router;
