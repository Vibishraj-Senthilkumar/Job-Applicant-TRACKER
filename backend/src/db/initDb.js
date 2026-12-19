const fs = require('fs');
const path = require('path');
const { pool, closePool } = require('../config/db');
const config = require('../config/env');

async function initDatabase() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  const targetLabel = config.db.connectionString
    ? 'configured DATABASE_URL (PostgreSQL)'
    : `"${config.db.database}" at ${config.db.host}:${config.db.port}`;

  console.log(`[DB Init] Applying schema to ${targetLabel}...`);

  await pool.query(schemaSql);
  console.log('[DB Init] Schema applied successfully.');
}

initDatabase()
  .catch((error) => {
    console.error('[DB Init] Failed to initialize database:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closePool();
  });
