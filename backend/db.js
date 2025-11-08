// backend/db.js
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dataDir = path.join(__dirname, 'data');
const dbFile = path.join(dataDir, 'vibe.db');

if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);

// create and export DB instance synchronously so routes can use it immediately
const db = new sqlite3.Database(dbFile, (err) => {
  if (err) {
    console.error('Failed to open DB:', err);
  }
});

function init() {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run(`CREATE TABLE IF NOT EXISTS products (
        id TEXT PRIMARY KEY,
        name TEXT,
        price REAL
      )`);

      db.run(`CREATE TABLE IF NOT EXISTS cart (
        id TEXT PRIMARY KEY,
        productId TEXT,
        name TEXT,
        price REAL,
        qty INTEGER
      )`);

      db.get('SELECT COUNT(*) AS cnt FROM products', (err, row) => {
        if (err) return reject(err);
        if (row && row.cnt === 0) {
          const items = [
            ['p1','Wireless Headphones', 1499.0],
            ['p2','Vibe T-Shirt', 499.0],
            ['p3','Bluetooth Speaker', 2199.0],
            ['p4','USB-C Charger', 799.0],
            ['p5','Mug - Vibe', 299.0]
          ];
          const stmt = db.prepare('INSERT INTO products(id,name,price) VALUES (?, ?, ?)');
          items.forEach(i => stmt.run(i));
          stmt.finalize((err2) => {
            if (err2) console.error('Insert sample err', err2);
            console.log('Inserted sample products (if none existed).');
            resolve();
          });
        } else {
          resolve();
        }
      });
    });
  });
}

module.exports = { db, init };
