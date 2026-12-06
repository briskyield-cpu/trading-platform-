const db = require('better-sqlite3')('trading.db');

console.log('--- Pending orders (all) ---');
console.log(db.prepare("SELECT id, symbol, side, quantity, trigger_price, status, triggered_at FROM pending_orders ORDER BY id DESC").all());

console.log('--- Recent filled orders ---');
console.log(db.prepare("SELECT id, symbol, side, quantity, price, commission, created_at FROM orders ORDER BY id DESC LIMIT 5").all());

console.log('--- Current positions ---');
console.log(db.prepare("SELECT symbol, quantity, avg_price FROM positions").all());

console.log('--- Balance ---');
console.log(db.prepare("SELECT email, balance FROM users WHERE email = 'briskyield@gmail.com'").get());