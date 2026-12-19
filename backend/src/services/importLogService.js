const db = require('../config/db');

async function createImportLog(client, { fileName, totalRows }) {
  const result = await client.query(
    `INSERT INTO import_logs (file_name, total_rows, status)
     VALUES ($1, $2, 'processing')
     RETURNING id`,
    [String(fileName).slice(0, 255), totalRows]
  );
  return result.rows[0].id;
}

async function finalizeImportLog(client, importId, summary) {
  const result = await client.query(
    `UPDATE import_logs
     SET inserted_count = $1,
         duplicate_in_file_count = $2,
         duplicate_in_db_count = $3,
         total_duplicate_count = $4,
         invalid_email_count = $5,
         status = 'completed'
     WHERE id = $6
     RETURNING *`,
    [
      summary.insertedCount,
      summary.duplicateInFileCount,
      summary.duplicateInDbCount,
      summary.totalDuplicateCount,
      summary.invalidEmailCount,
      importId,
    ]
  );
  return result.rows[0];
}

async function listImportLogs({ page = 1, limit = 10 } = {}) {
  const offset = (page - 1) * limit;

  const [countResult, dataResult] = await Promise.all([
    db.query('SELECT COUNT(*)::int AS total FROM import_logs'),
    db.query(
      `SELECT id,
              file_name,
              total_rows,
              inserted_count,
              duplicate_in_file_count,
              duplicate_in_db_count,
              total_duplicate_count,
              invalid_email_count,
              status,
              created_at
       FROM import_logs
       ORDER BY created_at DESC, id DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    ),
  ]);

  const total = countResult.rows[0].total;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    items: dataResult.rows,
    meta: {
      page,
      limit,
      total,
      totalPages,
    },
  };
}

module.exports = {
  createImportLog,
  finalizeImportLog,
  listImportLogs,
};
