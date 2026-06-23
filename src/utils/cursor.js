/**
 * @file utils/cursor.js
 * @description Cursor encoding / decoding helpers for keyset pagination.
 *
 * Cursors are base64url-encoded JSON objects that carry the `created_at`
 * timestamp and `id` of the last row on the previous page. This avoids
 * the performance pitfalls of OFFSET-based pagination on large tables.
 */

/**
 * Encode a cursor from the last row's created_at and id.
 *
 * @param {string} createdAt - ISO-8601 timestamp of the last row.
 * @param {number} id        - Primary key of the last row.
 * @returns {string} Base64url-encoded cursor string.
 */
function encodeCursor(createdAt, id) {
  return Buffer.from(JSON.stringify({ c: createdAt, i: id })).toString('base64url');
}

/**
 * Decode a cursor string back to its component values.
 *
 * @param {string} cursor - Base64url-encoded cursor from the client.
 * @returns {{ createdAt: string, id: number } | null} Decoded values, or
 *   `null` if the cursor is malformed.
 */
function decodeCursor(cursor) {
  try {
    const parsed = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf-8'));
    return { createdAt: parsed.c, id: parsed.i };
  } catch {
    return null;
  }
}

module.exports = { encodeCursor, decodeCursor };
