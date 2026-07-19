// Run with: npm run migrate
// Reads schema.sql and executes it against DATABASE_URL
const fs = require('fs');
const path = require('path');
const pool = require('./db');

async function migrate() {
  try {
    const sql = fs.readFileSync(path.join(__dirname, '../../schema.sql'), 'utf8');
    await pool.query(sql);
    console.log('Database schema created successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
}

migrate();
