/**
 * @file constants/products.js
 * @description Shared product constants used by both the seed script and
 * the bulk-insert API route.
 *
 * Keeping these in one place avoids duplication and ensures the seed data
 * and the runtime mock-data generator always stay in sync.
 */

/** @type {readonly string[]} */
const CATEGORIES = Object.freeze([
  'Electronics',
  'Clothing',
  'Home & Garden',
  'Sports & Outdoors',
  'Books',
  'Toys & Games',
  'Food & Beverage',
  'Health & Beauty',
  'Automotive',
  'Office Supplies',
]);

/** @type {readonly string[]} */
const ADJECTIVES = Object.freeze([
  'Premium', 'Ultra', 'Pro', 'Elite', 'Classic',
  'Deluxe', 'Essential', 'Advanced', 'Compact', 'Eco',
  'Smart', 'Turbo', 'Mega', 'Mini', 'Super',
  'Hyper', 'Flex', 'Max', 'Nano', 'Quantum',
]);

/** @type {readonly string[]} */
const NOUNS = Object.freeze([
  'Widget', 'Gadget', 'Device', 'Tool', 'Kit',
  'Pack', 'Set', 'System', 'Module', 'Unit',
  'Station', 'Hub', 'Controller', 'Sensor', 'Adapter',
  'Charger', 'Speaker', 'Monitor', 'Keyboard', 'Mouse',
]);

module.exports = { CATEGORIES, ADJECTIVES, NOUNS };
