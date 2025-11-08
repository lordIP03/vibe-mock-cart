// backend/routes/cart.js
const express = require('express');
const router = express.Router();
const { db } = require('../db');
const { v4: uuidv4 } = require('uuid');

router.get('/', (req, res) => {
  if (!db) return res.status(500).json({ error: 'DB not available' });
  db.all('SELECT * FROM cart', (err, rows) => {
    if (err) return res.status(500).json({ error: 'DB error' });
    const total = rows.reduce((s, r) => s + r.price * r.qty, 0);
    res.json({ items: rows, total });
  });
});

router.post('/', (req, res) => {
  const { productId, qty } = req.body;
  if (!productId || !qty) return res.status(400).json({ error: 'productId and qty required' });

  db.get('SELECT id, name, price FROM products WHERE id = ?', [productId], (err, product) => {
    if (err) return res.status(500).json({ error: 'DB error' });
    if (!product) return res.status(404).json({ error: 'Product not found' });

    db.get('SELECT * FROM cart WHERE productId = ?', [productId], (err2, existing) => {
      if (err2) return res.status(500).json({ error: 'DB error' });
      if (existing) {
        const newQty = existing.qty + Number(qty);
        db.run('UPDATE cart SET qty = ? WHERE id = ?', [newQty, existing.id], function (e) {
          if (e) return res.status(500).json({ error: 'DB error' });
          return res.json({ message: 'Updated qty', id: existing.id });
        });
      } else {
        const id = uuidv4();
        db.run('INSERT INTO cart(id, productId, name, price, qty) VALUES(?,?,?,?,?)', [id, product.id, product.name, product.price, qty], function (e) {
          if (e) return res.status(500).json({ error: 'DB error' });
          return res.status(201).json({ message: 'Added to cart', id });
        });
      }
    });
  });
});

router.delete('/:id', (req, res) => {
  const id = req.params.id;
  db.run('DELETE FROM cart WHERE id = ?', [id], function (err) {
    if (err) return res.status(500).json({ error: 'DB error' });
    if (this.changes === 0) return res.status(404).json({ error: 'Item not found' });
    res.json({ message: 'Removed' });
  });
});

router.put('/:id', (req, res) => {
  const id = req.params.id;
  const { qty } = req.body;
  if (qty == null) return res.status(400).json({ error: 'qty required' });
  db.run('UPDATE cart SET qty = ? WHERE id = ?', [qty, id], function (err) {
    if (err) return res.status(500).json({ error: 'DB error' });
    if (this.changes === 0) return res.status(404).json({ error: 'Item not found' });
    res.json({ message: 'Updated' });
  });
});

router.post('/checkout', (req, res) => {
  const { cartItems, name, email } = req.body;
  if (!Array.isArray(cartItems)) return res.status(400).json({ error: 'cartItems required' });

  const productIds = cartItems.map(i => i.productId);
  if (productIds.length === 0) return res.status(400).json({ error: 'cartItems empty' });

  const placeholders = productIds.map(() => '?').join(',');
  db.all(`SELECT id, name, price FROM products WHERE id IN (${placeholders})`, productIds, (err, products) => {
    if (err) return res.status(500).json({ error: 'DB error' });

    const productMap = {};
    products.forEach(p => (productMap[p.id] = p));
    let total = 0;
    cartItems.forEach(ci => {
      const p = productMap[ci.productId];
      if (p) total += p.price * ci.qty;
    });

    const receipt = { id: Date.now().toString(), total, timestamp: new Date().toISOString(), name: name || null, email: email || null };

    db.run('DELETE FROM cart', [], function (dErr) {
      if (dErr) console.error('Failed clearing cart after checkout', dErr);
      res.json({ receipt });
    });
  });
});

module.exports = router;
