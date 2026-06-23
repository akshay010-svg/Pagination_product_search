/**
 * @file middleware/errorHandler.js
 * @description Global Express error-handling middleware.
 *
 * Any error thrown (or passed via `next(err)`) in a route handler ends up
 * here. It logs the error server-side and returns a consistent JSON
 * envelope `{ error, status }` to the client.
 */

/**
 * Express error-handling middleware (4-argument signature).
 *
 * @param {Error}              err  - The thrown or forwarded error.
 * @param {import('express').Request}  _req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} _next
 */
function errorHandler(err, _req, res, _next) {
  const status = err.status || 500;
  const message = err.expose ? err.message : 'Internal server error';

  console.error(`[ErrorHandler] ${status} — ${err.message}`);

  res.status(status).json({ error: message, status });
}

module.exports = errorHandler;
