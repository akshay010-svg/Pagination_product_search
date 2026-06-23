/**
 * @file server.js
 * @description Minimal application entry point.
 *
 * Responsibilities (and nothing more):
 *   1. Load configuration (which triggers dotenv).
 *   2. Set up Express middleware (static files, JSON parsing).
 *   3. Mount the route aggregator.
 *   4. Attach the global error handler.
 *   5. Start listening.
 */

const express = require('express');
const path = require('path');

const config = require('./config');
const routes = require('./routes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// ── Middleware ──────────────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// ── Routes ─────────────────────────────────────────────────────────────
app.use(routes);

// ── Error handling (must be registered AFTER routes) ───────────────────
app.use(errorHandler);

// ── Start ──────────────────────────────────────────────────────────────
app.listen(config.port, () => {
  console.log(`\n🚀 Product Browser server running at http://localhost:${config.port}\n`);
});
