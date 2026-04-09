const db = require('../db/connection');

// POST /supplier
async function createSupplier(req, res) {
  const { name, city } = req.body;

  if (!name || name.trim() === '') {
    return res.status(400).json({ message: 'Supplier name is required' });
  }
  if (!city || city.trim() === '') {
    return res.status(400).json({ message: 'Supplier city is required' });
  }

  try {
    const result = await new Promise((resolve, reject) => {
      db.run('INSERT INTO suppliers (name, city) VALUES (?, ?)', [name.trim(), city.trim()], function(err) {
        if (err) reject(err);
        else resolve({ lastID: this.lastID });
      });
    });

    const newSupplier = await new Promise((resolve, reject) => {
      db.get('SELECT * FROM suppliers WHERE id = ?', [result.lastID], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    return res.status(201).json({ message: 'Supplier created', supplier: newSupplier });
  } catch (err) {
    return res.status(500).json({ message: 'Database error', error: err.message });
  }
}

// GET /supplier  (bonus: list all)
async function getAllSuppliers(req, res) {
  try {
    const suppliers = await new Promise((resolve, reject) => {
      db.all('SELECT * FROM suppliers ORDER BY id', [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
    return res.json({ count: suppliers.length, suppliers });
  } catch (err) {
    return res.status(500).json({ message: 'Database error', error: err.message });
  }
}

module.exports = { createSupplier, getAllSuppliers };
