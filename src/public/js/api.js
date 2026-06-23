/**
 * api.js — Data Access Layer
 *
 * Pure fetch wrappers — zero DOM knowledge.
 * Every function returns parsed JSON; callers handle rendering.
 */

window.App = window.App || {};

window.App.API = {

  /**
   * GET /api/products — paginated product list.
   * @param {Object}  opts
   * @param {number}  opts.limit    - Items per page.
   * @param {string}  opts.category - Category filter ('' = all).
   * @param {string}  opts.cursor   - Cursor token for the requested page.
   * @returns {Promise<{data: Array, nextCursor: string|null, hasMore: boolean}>}
   */
  getProducts: async function ({ limit, category, cursor }) {
    const base = window.App.Config.API_BASE;
    const url  = `${base}/products?limit=${limit}&category=${encodeURIComponent(category)}&cursor=${encodeURIComponent(cursor)}`;
    const res  = await fetch(url);
    return res.json();
  },

  /**
   * GET /api/categories — distinct categories with counts.
   * @returns {Promise<Array<{category: string, count: number}>>}
   */
  getCategories: async function () {
    const res = await fetch(`${window.App.Config.API_BASE}/categories`);
    return res.json();
  },

  /**
   * GET /api/stats — aggregate database statistics.
   * @returns {Promise<{total: number}>}
   */
  getStats: async function () {
    const res = await fetch(`${window.App.Config.API_BASE}/stats`);
    return res.json();
  },

  /**
   * POST /api/products/bulk — insert mock products.
   * @param {number} count - Number of products to generate.
   * @returns {Promise<Response>}  Raw Response so callers can check `res.ok`.
   */
  postBulk: async function (count) {
    return fetch(`${window.App.Config.API_BASE}/products/bulk`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ count })
    });
  }
};
