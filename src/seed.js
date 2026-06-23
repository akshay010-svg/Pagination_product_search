/**
 * @file seed.js
 * @description Seed script — Generates 200,000 products in the database.
 *
 * Strategy: Uses PostgreSQL UNNEST to bulk-insert 10,000 rows per query,
 * completing all 200,000 rows in ~20 batches. This avoids the slow
 * one-row-at-a-time INSERT approach entirely.
 *
 * Usage: npm run seed
 */

const pool = require('./config/database');
const { CATEGORIES, ADJECTIVES, NOUNS } = require('./constants/products');

const TOTAL_PRODUCTS = 200_000;
const BATCH_SIZE = 10_000;

/**
 * Generates parallel arrays for a single batch of products,
 * suitable for UNNEST-based bulk insertion.
 *
 * @param {number} batchSize  - Number of rows in this batch.
 * @param {number} batchIndex - Zero-based batch ordinal (for unique naming).
 * @returns {{ names: string[], categories: string[], prices: number[], createdAts: string[], updatedAts: string[] }}
 */
function generateBatch(batchSize, batchIndex) {
  const names = new Array(batchSize);
  const categories = new Array(batchSize);
  const prices = new Array(batchSize);
  const createdAts = new Array(batchSize);
  const updatedAts = new Array(batchSize);

  // Base timestamp: spread products over the last 90 days
  const now = Date.now();
  const ninetyDaysMs = 90 * 24 * 60 * 60 * 1000;

  for (let i = 0; i < batchSize; i++) {
    const globalIndex = batchIndex * BATCH_SIZE + i;

    const adj = ADJECTIVES[globalIndex % ADJECTIVES.length];
    const noun = NOUNS[Math.floor(globalIndex / ADJECTIVES.length) % NOUNS.length];
    const cat = CATEGORIES[globalIndex % CATEGORIES.length];

    names[i] = `${adj} ${noun} ${globalIndex + 1}`;
    categories[i] = cat;
    prices[i] = parseFloat((Math.random() * 999 + 1).toFixed(2)); // $1.00 – $1000.00

    // Spread created_at across 90 days so products have diverse timestamps
    const offsetMs = Math.floor(Math.random() * ninetyDaysMs);
    const createdAt = new Date(now - offsetMs);
    const updatedAt = new Date(
      createdAt.getTime() + Math.floor(Math.random() * (now - createdAt.getTime()))
    );

    createdAts[i] = createdAt.toISOString();
    updatedAts[i] = updatedAt.toISOString();
  }

  return { names, categories, prices, createdAts, updatedAts };
}

/**
 * Main seed function — drops and recreates the products table, bulk-inserts
 * rows, creates indexes, and prints verification stats.
 */
async function seed() {
  const client = await pool.connect();

  try {
    console.log('🚀 Starting seed process...\n');

    // ── 1. Create table ──────────────────────────────────────────────
    await client.query(`
      DROP TABLE IF EXISTS products;

      CREATE TABLE products (
        id         SERIAL PRIMARY KEY,
        name       VARCHAR(255)              NOT NULL,
        category   VARCHAR(100)              NOT NULL,
        price      DECIMAL(10, 2)            NOT NULL,
        created_at TIMESTAMPTZ               NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ               NOT NULL DEFAULT NOW()
      );
    `);
    console.log('✅ Table "products" created.\n');

    // ── 2. Bulk insert using UNNEST ──────────────────────────────────
    const totalBatches = Math.ceil(TOTAL_PRODUCTS / BATCH_SIZE);
    const startTime = Date.now();

    for (let b = 0; b < totalBatches; b++) {
      const currentBatchSize = Math.min(BATCH_SIZE, TOTAL_PRODUCTS - b * BATCH_SIZE);
      const { names, categories, prices, createdAts, updatedAts } =
        generateBatch(currentBatchSize, b);

      await client.query(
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

      const progress = (((b + 1) / totalBatches) * 100).toFixed(0);
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
      console.log(
        `   Batch ${b + 1}/${totalBatches} — ${progress}% done (${elapsed}s elapsed)`
      );
    }

    const totalTime = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`\n✅ Inserted ${TOTAL_PRODUCTS.toLocaleString()} products in ${totalTime}s.\n`);

    // ── 3. Create indexes for fast cursor pagination ─────────────────
    console.log('📇 Creating indexes...');

    await client.query(`
      CREATE INDEX idx_products_created_id
        ON products (created_at DESC, id DESC);
    `);
    await client.query(`
      CREATE INDEX idx_products_cat_created_id
        ON products (category, created_at DESC, id DESC);
    `);

    console.log('✅ Indexes created.\n');

    // ── 4. Verify ────────────────────────────────────────────────────
    const countResult = await client.query('SELECT COUNT(*) AS total FROM products');
    console.log(`🔢 Total products in DB: ${countResult.rows[0].total}`);

    const catResult = await client.query(
      'SELECT category, COUNT(*) AS count FROM products GROUP BY category ORDER BY category'
    );
    console.log('\n📊 Products per category:');
    catResult.rows.forEach((row) => {
      console.log(`   ${row.category}: ${Number(row.count).toLocaleString()}`);
    });

    console.log('\n🎉 Seeding complete!');
  } catch (err) {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
