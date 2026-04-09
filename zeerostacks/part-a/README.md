# Zeerostock — Inventory Search API + UI (Part A)

A Node.js + Express backend with a plain HTML/CSS/JS frontend that lets buyers search surplus inventory across suppliers.

---

## Tech Stack

| Layer    | Technology         |
|----------|--------------------|
| Backend  | Node.js + Express  |
| Data     | Static JSON file   |
| Frontend | HTML, CSS, JS (Fetch API) |

---

## Features

- `GET /search` API with query parameters: `q`, `category`, `minPrice`, `maxPrice`
- Case-insensitive partial product name search
- Combined multi-filter support
- Edge case handling: empty queries, invalid price range (400 response), no matches
- Frontend: search form, category dropdown, price range inputs, results table, "No results found" state

---

## How to Run Locally

```bash
cd backend
npm install
npm start
```

Then open your browser at: `http://localhost:3000`

For development with auto-restart:
```bash
npm run dev
```

---

## Search Logic Explained

1. All 15 inventory records are loaded into memory from `data/inventory.json` when the server starts.
2. On each `GET /search` request, the server reads query parameters from `req.query`.
3. Filters are applied **in sequence** on a working copy of the array:
   - **Name filter (`q`):** Uses `.toLowerCase().includes()` on both the query and the product name — this makes the match case-insensitive and partial (e.g., `"chai"` matches `"Office Chair"`).
   - **Category filter:** Case-insensitive exact match using `.toLowerCase() ===`.
   - **Price filters:** Numeric comparisons (`>=` for minPrice, `<=` for maxPrice).
4. If `minPrice > maxPrice`, a `400 Bad Request` is returned before filtering begins.
5. If no query params are provided, all records are returned (no filters applied).
6. An empty `q` value is treated as "no name filter" — it does not crash or restrict results.

---

## One Performance Improvement for Large Datasets

**Problem:** With 10–15 records, a full array scan per request is fine. With 100,000+ records, this becomes slow.

**Improvement: Full-text search index using a database (e.g., PostgreSQL with `tsvector`)**

Move the inventory data to a database and add a full-text search index on `product_name`. This allows the database engine to search across millions of rows in milliseconds using an optimised B-tree or inverted index, instead of scanning every row in JavaScript.

Other practical improvements include:
- **Pagination** — limit results to 20 per page to reduce payload size
- **Debounced search** — delay API calls until the user stops typing (reduces request volume)
- **Category index** — a simple `CREATE INDEX ON inventory(category)` speeds up category-only queries significantly
