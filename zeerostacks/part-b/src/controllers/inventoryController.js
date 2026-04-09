const db = require('../db/connection');

// POST /inventory
async function createInventory(req, res) {
  const { supplier_id, product_name, quantity, price } = req.body;

  // --- Validate required fields ---
  if (!supplier_id) {
    return res.status(400).json({ message: 'supplier_id is required' });
  }
  if (!product_name || product_name.trim() === '') {
    return res.status(400).json({ message: 'product_name is required' });
  }
  if (quantity === undefined || quantity === null) {
    return res.status(400).json({ message: 'quantity is required' });
  }
  if (price === undefined || price === null) {
    return res.status(400).json({ message: 'price is required' });
  }

  // --- Validate types / rules ---
  if (isNaN(Number(quantity)) || Number(quantity) < 0) {
    return res.status(400).json({ message: 'Quantity must be 0 or more' });
  }
  if (isNaN(Number(price)) || Number(price) <= 0) {
    return res.status(400).json({ message: 'Price must be greater than 0' });
  }

  try {
    // --- Validate supplier exists ---
    const supplier = await new Promise((resolve, reject) => {
      db.get('SELECT * FROM suppliers WHERE id = ?', [Number(supplier_id)], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
    if (!supplier) {
      return res.status(400).json({ message: `Invalid supplier_id: supplier ${supplier_id} does not exist` });
    }

    const result = await new Promise((resolve, reject) => {
      db.run('INSERT INTO inventory (supplier_id, product_name, quantity, price) VALUES (?, ?, ?, ?)', [Number(supplier_id), product_name.trim(), Number(quantity), Number(price)], function(err) {
        if (err) reject(err);
        else resolve({ lastID: this.lastID });
      });
    });

    const newItem = await new Promise((resolve, reject) => {
      db.get('SELECT * FROM inventory WHERE id = ?', [result.lastID], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
    return res.status(201).json({ message: 'Inventory item created', item: newItem });
  } catch (err) {
    return res.status(500).json({ message: 'Database error', error: err.message });
  }
}

// GET /inventory
async function getAllInventory(req, res) {
  try {
    const items = await new Promise((resolve, reject) => {
      db.all(`
        SELECT
          i.id,
          i.product_name,
          i.quantity,
          i.price,
          i.supplier_id,
          s.name AS supplier_name,
          s.city AS supplier_city,
          (i.quantity * i.price) AS total_value
        FROM inventory i
        JOIN suppliers s ON s.id = i.supplier_id
        ORDER BY i.id
      `, [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });

    return res.json({ count: items.length, items });
  } catch (err) {
    return res.status(500).json({ message: 'Database error', error: err.message });
  }
}

// GET /inventory/grouped  — required grouped query
async function getInventoryGroupedBySupplier(req, res) {
  try {
    const grouped = await new Promise((resolve, reject) => {
      db.all(`
        SELECT
          s.id       AS supplier_id,
          s.name     AS supplier_name,
          s.city     AS supplier_city,
          COUNT(i.id) AS total_products,
          SUM(i.quantity) AS total_quantity,
          ROUND(SUM(i.quantity * i.price), 2) AS total_inventory_value
        FROM suppliers s
        JOIN inventory i ON s.id = i.supplier_id
        GROUP BY s.id, s.name, s.city
        ORDER BY total_inventory_value DESC
      `, [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });

    return res.json({ count: grouped.length, grouped });
  } catch (err) {
    return res.status(500).json({ message: 'Database error', error: err.message });
  }
}

module.exports = { createInventory, getAllInventory, getInventoryGroupedBySupplier };
