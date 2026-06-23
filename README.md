# ⚡ Product Browser

**A high-performance product browsing API with cursor-based pagination, built to handle 200,000+ records with guaranteed data consistency.**

Traditional offset-based pagination (`LIMIT/OFFSET`) breaks down in production environments where data changes between page loads — users see duplicate rows or miss records entirely. Product Browser solves this by implementing **cursor-based pagination** using composite `(created_at, id)` tuples, backed by purpose-built composite indexes. The result is a system where users can browse hundreds of thousands of products with zero data inconsistency, even while new products are being inserted in real-time.

---

## 🏗️ Architecture Overview

### 1. Cursor-Based Pagination

Offset pagination (`OFFSET 200 LIMIT 50`) tells PostgreSQL: *"skip the first 200 rows."* If 10 new rows are inserted before the user loads the next page, the offset shifts — the user either sees duplicates of previously viewed items or skips items entirely.

Cursor pagination eliminates this by anchoring each page request to a **specific row** in the dataset. Instead of "give me rows 201–250", the query says "give me the next 50 rows **after** this specific product." This position is encoded as a `(created_at, id)` tuple, which uniquely and immutably identifies every row.

```sql
-- Instead of:   OFFSET 200 LIMIT 50  (fragile)
-- We use:
WHERE (created_at, id) < ($cursor_created_at, $cursor_id)
ORDER BY created_at DESC, id DESC
LIMIT 50
```

### 2. Composite Indexes

Two indexes are created to support index-only scans for the most common query patterns:

| Index | Columns | Purpose |
|-------|---------|---------|
| `idx_products_created_id` | `(created_at DESC, id DESC)` | Unfiltered browsing — powers the default "all products" view |
| `idx_products_cat_created_id` | `(category, created_at DESC, id DESC)` | Category-filtered browsing — PostgreSQL uses this index for filtered + paginated queries |

Both indexes use **descending** order to match the `ORDER BY created_at DESC, id DESC` clause, avoiding a costly reverse index scan.

### 3. Bulk Seeding with `UNNEST`

The seed script inserts 200,000 rows using PostgreSQL's `UNNEST` function instead of individual `INSERT` statements:

```sql
INSERT INTO products (name, category, price, created_at, updated_at)
SELECT * FROM UNNEST($1::text[], $2::text[], $3::decimal[], $4::timestamptz[], $5::timestamptz[])
```

**Why this matters:** A traditional row-by-row approach requires 200,000 network round-trips to the database. With `UNNEST`, we batch 10,000 rows per query, completing the entire seed in **20 network round-trips** — roughly a **10,000x reduction** in network overhead.

### 4. Data Consistency Guarantee

Cursor-based pagination provides a **stable viewport** into the dataset:

- New products receive a `created_at` timestamp *newer* than any existing cursor position
- Since we sort `DESC`, new items appear **before** the cursor, not after it
- The user's current position never shifts — no duplicates, no skipped rows

This guarantee holds regardless of how many concurrent inserts occur between page loads.

---

## 🛠️ Tech Stack

| Layer | Technology | Role |
|-------|-----------|------|
| **Runtime** | Node.js | Server-side JavaScript runtime |
| **Framework** | Express.js | HTTP routing and middleware |
| **Database** | PostgreSQL (Neon Serverless) | Persistent storage with advanced SQL features |
| **Frontend** | Vanilla HTML / CSS / JS | Zero-dependency UI for browsing and testing |
| **Driver** | `pg` (node-postgres) | PostgreSQL client with connection pooling |

---

## 📁 Project Structure

```
product-browser/
├── src/
│   ├── server.js          # Express server, API routes, cursor encode/decode logic
│   ├── db.js              # PostgreSQL connection pool (configured for Neon)
│   ├── seed.js            # Bulk seeder — 200k products via UNNEST batching
│   └── public/
│       ├── index.html      # Main HTML shell with sidebar + product grid layout
│       ├── index.css       # Dark theme UI with glassmorphism and animations
│       └── app.js          # Client-side fetch logic, pagination state machine
├── .env                   # Environment variables (not committed)
├── .env.example           # Template for required environment variables
├── .gitignore             # Excludes node_modules/ and .env
├── package.json           # Dependencies and npm scripts
└── README.md              # This file
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v18+ installed
- A **PostgreSQL** database (local or hosted — [Neon](https://neon.tech) free tier works perfectly)

### Setup

```bash
# 1. Clone the repository
git clone <your-repo-url>
cd product-browser

# 2. Install dependencies
npm install

# 3. Create your environment file
cp .env.example .env
# Edit .env and add your DATABASE_URL

# 4. Seed the database with 200,000 products
npm run seed

# 5. Start the development server (with file watching)
npm run dev
```

The server starts at `http://localhost:3000` by default.

### Available Scripts

| Script | Command | Description |
|--------|---------|-------------|
| `dev` | `npm run dev` | Starts the server with `--watch` for auto-restart on file changes |
| `start` | `npm start` | Starts the server (production mode, no file watching) |
| `seed` | `npm run seed` | Drops and recreates the `products` table, inserts 200k rows, creates indexes |

---

## 📖 API Documentation

### `GET /api/products`

Fetch a paginated list of products with optional category filtering.

**Query Parameters:**

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `category` | `string` | — | Filter by category name (e.g., `Electronics`) |
| `cursor` | `string` | — | Cursor from a previous response's `nextCursor` |
| `limit` | `integer` | `50` | Items per page (min: 1, max: 100) |

**Response:**

```json
{
  "data": [
    {
      "id": 200000,
      "name": "Premium Widget 200000",
      "category": "Electronics",
      "price": "542.99",
      "created_at": "2026-06-20T14:30:00.000Z",
      "updated_at": "2026-06-21T09:15:00.000Z"
    }
  ],
  "nextCursor": "eyJjIjoiMjAyNi0wNi0yMFQxNDozMDowMC4wMDBaIiwiaSI6MjAwMDAwfQ",
  "hasMore": true
}
```

---

### `GET /api/categories`

Returns all unique categories with their product counts.

**Response:**

```json
[
  { "category": "Automotive", "count": 20000 },
  { "category": "Books", "count": 20000 },
  { "category": "Clothing", "count": 20000 },
  { "category": "Electronics", "count": 20000 }
]
```

---

### `GET /api/stats`

Returns the total product count in the database.

**Response:**

```json
{
  "total": 200000
}
```

---

### `POST /api/products`

Create a single product.

**Request Body:**

```json
{
  "name": "Quantum Keyboard X1",
  "category": "Electronics",
  "price": 149.99
}
```

**Response (201):**

```json
{
  "id": 200001,
  "name": "Quantum Keyboard X1",
  "category": "Electronics",
  "price": "149.99",
  "created_at": "2026-06-23T08:00:00.000Z",
  "updated_at": "2026-06-23T08:00:00.000Z"
}
```

---

### `POST /api/products/bulk`

Bulk-insert mock products for testing pagination stability under concurrent writes.

**Request Body:**

```json
{
  "count": 50
}
```

> `count` must be between 1 and 500.

**Response (201):**

```json
{
  "message": "Successfully inserted 50 products."
}
```

---

## 🔄 How Cursor Pagination Works

### Step-by-Step Walkthrough

**Page 1 — Initial load (no cursor):**

```
Client:  GET /api/products?limit=24
Server:  SELECT ... ORDER BY created_at DESC, id DESC LIMIT 25
         (fetches 25 rows; returns 24 + sets hasMore=true)
```

The response includes `nextCursor` — a base64url-encoded JSON payload containing the `created_at` and `id` of the **last returned item**:

```json
{
  "nextCursor": "eyJjIjoiMjAyNi0wNi0yMFQxMDowMDowMC4wMDBaIiwiaSI6MTk5OTc3fQ"
}
```

Decoded: `{ "c": "2026-06-20T10:00:00.000Z", "i": 199977 }`

---

**Page 2 — Paginated request (with cursor):**

```
Client:  GET /api/products?limit=24&cursor=eyJjIjoi...
Server:  SELECT ... WHERE (created_at, id) < ('2026-06-20T10:00:00.000Z', 199977)
         ORDER BY created_at DESC, id DESC LIMIT 25
```

The `WHERE` clause uses PostgreSQL's **row value comparison** — it finds all rows that come *after* the last seen item in the sort order.

---

**What happens when new data is inserted between pages?**

```
                    Timeline
                    ────────

 Page 1 loaded ──►  User sees items #200,000 → #199,977
                    Cursor points to item #199,977

     ┌──────────────────────────────────────────┐
     │  ⚡ 50 NEW PRODUCTS INSERTED (IDs 200,001 → 200,050)  │
     │  These have created_at = NOW() (newest timestamps)      │
     └──────────────────────────────────────────┘

 Page 2 loaded ──►  WHERE (created_at, id) < (cursor)
                    New items have NEWER created_at → they are BEFORE the cursor
                    User sees items #199,976 → #199,953 ✅

                    ✅ No duplicates
                    ✅ No skipped items
                    ✅ User's position is perfectly stable
```

The cursor acts as an **immutable bookmark**. New rows with newer timestamps sort *before* the bookmark, so they never interfere with the user's forward pagination.

---

## ☁️ Deployment (Render)

### Environment Variables

| Variable | Value |
|----------|-------|
| `DATABASE_URL` | Your Neon PostgreSQL connection string |
| `PORT` | `3000` (Render assigns this automatically) |

### Render Configuration

| Setting | Value |
|---------|-------|
| **Build Command** | `npm install` |
| **Start Command** | `npm start` |
| **Node Version** | `18+` |

### Steps

1. Push your code to a GitHub repository
2. Create a new **Web Service** on [Render](https://render.com)
3. Connect your GitHub repo
4. Set the `DATABASE_URL` environment variable in Render's dashboard
5. Deploy — Render handles the rest

> **Note:** Run `npm run seed` once (locally or via Render Shell) to populate the database before first use.

---

## 📄 License

ISC
