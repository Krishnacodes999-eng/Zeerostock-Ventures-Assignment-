# Zeerostock — Inventory Database + APIs (Part B)

A Node.js + Express API backed by SQLite that manages suppliers and inventory items, with validation and a grouped aggregate query.

---

## Tech Stack

| Layer    | Technology              |
|----------|-------------------------|
| Backend  | Node.js + Express       |
| Database | SQLite (via better-sqlite3) |
| Testing  | Postman / curl          |

---

## Features

- `POST /supplier` — Create a supplier (name + city)
- `GET /supplier` — List all suppliers
- `POST /inventory` — Add an inventory item with validation
- `GET /inventory` — List all inventory with joined supplier info
- `GET /inventory/grouped` — Inventory grouped by supplier, sorted by total value (quantity × price) descending

---

## Database Schema

### suppliers

| Column | Type    | Notes          |
|--------|---------|----------------|
| id     | INTEGER | Primary key, auto-increment |
| name   | TEXT    | Required       |
| city   | TEXT    | Required       |

### inventory

| Column       | Type    | Notes                          |
|--------------|---------|--------------------------------|
| id           | INTEGER | Primary key, auto-increment    |
| supplier_id  | INTEGER | Foreign key → suppliers(id)    |
| product_name | TEXT    | Required                       |
| quantity     | INTEGER | Must be ≥ 0                    |
| price        | REAL    | Must be > 0                    |

**Relationship:** One supplier → many inventory items (one-to-many via `supplier_id` foreign key).

---

## Why SQL (SQLite) over NoSQL

The supplier-to-inventory relationship is structured and well-defined — one supplier has many items, and every inventory row must belong to a valid supplier. SQL handles this naturally with:
- **Foreign keys** to enforce referential integrity (no orphaned inventory rows)
- **CHECK constraints** to enforce quantity ≥ 0 and price > 0 at the database level
- **GROUP BY + aggregate functions** (`SUM`, `COUNT`) built into the query language — the grouped total value query is a single SQL statement

MongoDB could work, but would require application-level joins and manual constraint enforcement, adding complexity without benefit for this use case.

---

## Validation Rules

| Rule                            | HTTP Response      |
|---------------------------------|--------------------|
| Missing required fields         | 400 Bad Request    |
| `supplier_id` does not exist    | 400 Bad Request    |
| `quantity < 0`                  | 400 Bad Request    |
| `price <= 0`                    | 400 Bad Request    |

Foreign keys are enforced at the SQLite level (`PRAGMA foreign_keys = ON`) as a second layer of safety.

---

## How to Run Locally

```bash
cd part-b
npm install
npm start
```

Server runs at: `http://localhost:4000`

For development with auto-restart:
```bash
npm run dev
```

The SQLite database file (`inventory.db`) is created automatically in the project root on first run.

---

## Example API Usage

### Create a supplier
```
POST /supplier
Content-Type: application/json

{ "name": "ABC Traders", "city": "Mumbai" }
```

### Add inventory
```
POST /inventory
Content-Type: application/json

{ "supplier_id": 1, "product_name": "Office Chair", "quantity": 50, "price": 120 }
```

### Get grouped inventory (the required query)
```
GET /inventory/grouped
```
Returns all suppliers sorted by their total inventory value (highest first).

---

## One Indexing / Optimization Suggestion

**Add an index on `inventory.supplier_id`**

This index is already included in `schema.sql`:
```sql
CREATE INDEX idx_inventory_supplier_id ON inventory(supplier_id);
```

**Why it helps:** The grouped query joins `suppliers` and `inventory` on `supplier_id`. Without an index, SQLite does a full table scan of `inventory` for every supplier row. With the index, it uses a B-tree lookup — reducing the join cost from O(n×m) to O(n log m). At scale (tens of thousands of inventory rows), this is the single highest-impact optimisation for this schema.
