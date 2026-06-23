/**
 * @file utils/queryBuilder.js
 * @description Builds a parameterized SQL query for cursor-based product
 * pagination.
 *
 * Extracting the SQL construction into a pure function makes the
 * pagination logic independently testable — you can assert on the
 * returned `{ text, params }` without needing a running database.
 */

/**
 * Build the parameterized SQL for fetching a page of products.
 *
 * The query always fetches `limit + 1` rows so the caller can detect
 * whether a next page exists without running a separate COUNT query.
 *
 * @param {object}  options
 * @param {string|null}  options.category   - Category filter (or null for all).
 * @param {{ createdAt: string, id: number }|null} options.cursorData
 *   Decoded cursor from the previous page (or null for the first page).
 * @param {number}  options.limit - Maximum rows to return (before the +1 probe).
 * @returns {{ text: string, params: Array }} Parameterized query ready for pg.
 */
function buildProductQuery({ category, cursorData, limit }) {
  const conditions = [];
  const params = [];
  let idx = 1;

  if (category) {
    conditions.push(`category = $${idx++}`);
    params.push(category);
  }

  if (cursorData) {
    conditions.push(`(created_at, id) < ($${idx}::timestamptz, $${idx + 1}::int)`);
    params.push(cursorData.createdAt, cursorData.id);
    idx += 2;
  }

  const where = conditions.length > 0
    ? `WHERE ${conditions.join(' AND ')}`
    : '';

  params.push(limit + 1);

  const text = `
    SELECT id, name, category, price, created_at, updated_at
    FROM products
    ${where}
    ORDER BY created_at DESC, id DESC
    LIMIT $${idx}
  `;

  return { text, params };
}

module.exports = { buildProductQuery };
