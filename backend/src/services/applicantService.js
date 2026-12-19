const db = require('../config/db');
const ApiError = require('../utils/ApiError');
const { parseAndValidateCsv } = require('./csvService');
const {
  toDuplicateRecord,
  deduplicateInMemory,
  partitionAgainstDatabase,
  buildDuplicateSummary,
} = require('./deduplicationService');
const { createImportLog, finalizeImportLog } = require('./importLogService');

// Strict allowlist prevents SQL injection through dynamic ORDER BY clauses
const SORT_COLUMN_MAP = {
  full_name: 'full_name',
  email: 'email',
  job_role: 'job_role',
  city: 'city',
  experience_years: 'experience_years',
  status: 'status',
  created_at: 'created_at',
};

function buildFilterQuery({ search, city, emailStatus, includeEmailSearch = false }) {
  const conditions = [];
  const params = [];

  if (search && search.trim().length > 0) {
    params.push(`%${search.trim().toLowerCase()}%`);
    const idx = params.length;
    if (includeEmailSearch) {
      conditions.push(
        `(LOWER(full_name) LIKE $${idx} OR LOWER(job_role) LIKE $${idx} OR LOWER(COALESCE(email, '')) LIKE $${idx})`
      );
    } else {
      conditions.push(`(LOWER(full_name) LIKE $${idx} OR LOWER(job_role) LIKE $${idx})`);
    }
  }

  if (city && city.trim().length > 0 && city.trim().toLowerCase() !== 'all') {
    params.push(city.trim().toLowerCase());
    conditions.push(`LOWER(city) = $${params.length}`);
  }

  if (emailStatus === 'valid') {
    conditions.push('is_email_valid = TRUE');
  } else if (emailStatus === 'invalid') {
    conditions.push('is_email_valid = FALSE');
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return { whereClause, params };
}

function resolveSort(sortBy, sortOrder) {
  const column = SORT_COLUMN_MAP[sortBy] || 'created_at';
  const direction = String(sortOrder || '').toLowerCase() === 'asc' ? 'ASC' : 'DESC';
  return { column, direction };
}

async function insertDuplicateRemovals(client, importId, duplicateRecords) {
  if (!duplicateRecords.length) {
    return;
  }

  const chunkSize = 200;
  for (let i = 0; i < duplicateRecords.length; i += chunkSize) {
    const chunk = duplicateRecords.slice(i, i + chunkSize);
    const values = [];
    const params = [];

    chunk.forEach((record, index) => {
      const base = index * 7;
      values.push(
        `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7})`
      );
      params.push(
        importId,
        record.full_name,
        record.email,
        record.email_normalized,
        record.job_role,
        record.city,
        record.duplicate_source
      );
    });

    await client.query(
      `INSERT INTO duplicate_removals (
        import_id,
        full_name,
        email,
        email_normalized,
        job_role,
        city,
        duplicate_source
      ) VALUES ${values.join(', ')}`,
      params
    );
  }
}

/**
 * Processes a CSV buffer inside a PostgreSQL transaction:
 *   1. Validate & parse CSV rows (with email normalization/validation)
 *   2. Remove in-file duplicate emails via deduplicationService
 *   3. Check existing DB emails inside BEGIN...COMMIT
 *   4. Insert clean rows with ON CONFLICT (email_normalized) DO NOTHING guard
 *   5. Persist every removed duplicate record into duplicate_removals
 *   6. Persist accurate import metrics into import_logs
 */
async function importApplicantsFromCsv({ fileBuffer, fileName }) {
  const { records, totalRows, detectedColumns } = parseAndValidateCsv(fileBuffer);

  // Stage 1: in-file deduplication
  const inFileResult = deduplicateInMemory(records);

  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    const importId = await createImportLog(client, { fileName, totalRows });

    // Stage 2: database deduplication within the same transaction
    const dbPartition = await partitionAgainstDatabase(client, inFileResult.uniqueRecords);

    let insertedCount = 0;
    let raceDuplicateCount = 0;
    let insertedInvalidEmailCount = 0;
    const raceDuplicateRecords = [];
    const insertedInvalidEmailRecords = [];

    for (const row of dbPartition.recordsToInsert) {
      const insertResult = await client.query(
        `INSERT INTO applicants (
          full_name,
          email,
          email_normalized,
          phone,
          job_role,
          city,
          experience_years,
          skills,
          status,
          is_email_valid,
          email_issue,
          import_id
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        ON CONFLICT (email_normalized) DO NOTHING
        RETURNING id`,
        [
          row.full_name,
          row.email,
          row.email_normalized,
          row.phone,
          row.job_role,
          row.city,
          row.experience_years,
          row.skills,
          row.status,
          row.is_email_valid,
          row.email_issue,
          importId,
        ]
      );

      if (insertResult.rowCount === 1) {
        insertedCount += 1;
        if (!row.is_email_valid) {
          insertedInvalidEmailCount += 1;
          insertedInvalidEmailRecords.push({
            id: insertResult.rows[0].id,
            full_name: row.full_name,
            email: row.email,
            email_issue: row.email_issue,
            job_role: row.job_role,
            city: row.city,
          });
        }
      } else {
        // Guarded against simultaneous concurrent imports of the same email
        raceDuplicateCount += 1;
        raceDuplicateRecords.push(toDuplicateRecord(row, 'in_database'));
      }
    }

    const allDbDuplicates = [...dbPartition.duplicateInDbRecords, ...raceDuplicateRecords];
    const allRemovedDuplicates = [...inFileResult.duplicateInFileRecords, ...allDbDuplicates];

    await insertDuplicateRemovals(client, importId, allRemovedDuplicates);

    const summary = buildDuplicateSummary({
      totalRows,
      insertedCount,
      duplicateInFileCount: inFileResult.duplicateInFileCount,
      duplicateInDbCount: dbPartition.duplicateInDbCount + raceDuplicateCount,
      invalidEmailCount: insertedInvalidEmailCount,
      duplicateInFileRecords: inFileResult.duplicateInFileRecords,
      duplicateInDbRecords: allDbDuplicates,
      invalidEmailRecords: insertedInvalidEmailRecords,
    });

    const importLog = await finalizeImportLog(client, importId, summary);

    await client.query('COMMIT');

    return {
      importId: importLog.id,
      fileName: importLog.file_name,
      detectedColumns,
      ...summary,
      createdAt: importLog.created_at,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function listApplicants({
  search = '',
  city = '',
  emailStatus = 'all',
  page = 1,
  limit = 15,
  sortBy = 'created_at',
  sortOrder = 'desc',
  includeEmailSearch = false,
} = {}) {
  const { whereClause, params } = buildFilterQuery({
    search,
    city,
    emailStatus,
    includeEmailSearch,
  });
  const { column, direction } = resolveSort(sortBy, sortOrder);
  const offset = (page - 1) * limit;

  const countSql = `SELECT COUNT(*)::int AS total FROM applicants ${whereClause}`;
  const dataParams = [...params, limit, offset];
  const dataSql = `
    SELECT id,
           full_name,
           email,
           email_normalized,
           phone,
           job_role,
           city,
           experience_years,
           skills,
           status,
           is_email_valid,
           email_issue,
           import_id,
           created_at,
           updated_at
    FROM applicants
    ${whereClause}
    ORDER BY ${column} ${direction} NULLS LAST, id DESC
    LIMIT $${params.length + 1} OFFSET $${params.length + 2}
  `;

  const [countResult, dataResult] = await Promise.all([
    db.query(countSql, params),
    db.query(dataSql, dataParams),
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
      filters: {
        search: search.trim(),
        city: city.trim() || 'all',
        emailStatus,
        sortBy: column,
        sortOrder: direction.toLowerCase(),
      },
    },
  };
}

async function getApplicantsForExport({ search = '', city = '' } = {}) {
  const { whereClause, params } = buildFilterQuery({
    search,
    city,
    emailStatus: 'valid',
  });
  const sql = `
    SELECT id,
           full_name,
           email,
           phone,
           job_role,
           city,
           experience_years,
           skills,
           status,
           is_email_valid,
           email_issue,
           created_at
    FROM applicants
    ${whereClause}
    ORDER BY created_at DESC, id DESC
  `;

  const result = await db.query(sql, params);
  return result.rows;
}

async function getDistinctCities() {
  const result = await db.query(`
    SELECT DISTINCT ON (LOWER(city)) city
    FROM applicants
    WHERE city IS NOT NULL AND TRIM(city) <> ''
    ORDER BY LOWER(city) ASC, city ASC
  `);
  return result.rows.map((row) => row.city);
}

async function getDashboardStats() {
  const [applicantStatsResult, importStatsResult, trackedDupResult, lastImportResult] =
    await Promise.all([
      db.query(`
        SELECT
          COUNT(*)::int AS total_applicants,
          COUNT(*) FILTER (WHERE is_email_valid = TRUE)::int AS valid_emails,
          COUNT(*) FILTER (WHERE is_email_valid = FALSE)::int AS invalid_emails,
          COUNT(DISTINCT LOWER(city))::int AS total_cities
        FROM applicants
      `),
      db.query(`
        SELECT
          COUNT(*)::int AS total_imports,
          COALESCE(SUM(total_duplicate_count), 0)::int AS total_duplicates_removed,
          COALESCE(SUM(duplicate_in_file_count), 0)::int AS total_duplicates_in_file,
          COALESCE(SUM(duplicate_in_db_count), 0)::int AS total_duplicates_in_db
        FROM import_logs
        WHERE status = 'completed'
      `),
      db.query('SELECT COUNT(*)::int AS tracked_duplicate_removals FROM duplicate_removals'),
      db.query(`
        SELECT id,
               file_name,
               total_rows,
               inserted_count,
               duplicate_in_file_count,
               duplicate_in_db_count,
               total_duplicate_count,
               invalid_email_count,
               created_at
        FROM import_logs
        WHERE status = 'completed'
        ORDER BY created_at DESC, id DESC
        LIMIT 1
      `),
    ]);

  const a = applicantStatsResult.rows[0];
  const i = importStatsResult.rows[0];
  const t = trackedDupResult.rows[0];

  return {
    totalApplicants: a.total_applicants,
    validEmails: a.valid_emails,
    invalidEmails: a.invalid_emails,
    totalCities: a.total_cities,
    totalImports: i.total_imports,
    totalDuplicatesRemoved: i.total_duplicates_removed,
    totalDuplicatesInFile: i.total_duplicates_in_file,
    totalDuplicatesInDb: i.total_duplicates_in_db,
    trackedDuplicateRemovals: t.tracked_duplicate_removals,
    lastImport: lastImportResult.rows[0] || null,
  };
}

async function listDuplicateRemovals({
  search = '',
  source = 'all',
  importId = null,
  page = 1,
  limit = 10,
} = {}) {
  const conditions = [];
  const params = [];

  if (search && search.trim().length > 0) {
    params.push(`%${search.trim().toLowerCase()}%`);
    const idx = params.length;
    conditions.push(
      `(LOWER(d.full_name) LIKE $${idx} OR LOWER(d.email_normalized) LIKE $${idx} OR LOWER(COALESCE(d.email, '')) LIKE $${idx} OR LOWER(COALESCE(d.job_role, '')) LIKE $${idx} OR LOWER(COALESCE(d.city, '')) LIKE $${idx})`
    );
  }

  if (source === 'in_file' || source === 'in_database') {
    params.push(source);
    conditions.push(`d.duplicate_source = $${params.length}`);
  }

  if (importId !== null && Number.isInteger(importId) && importId > 0) {
    params.push(importId);
    conditions.push(`d.import_id = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const offset = (page - 1) * limit;

  const countSql = `SELECT COUNT(*)::int AS total FROM duplicate_removals d ${whereClause}`;
  const dataSql = `
    SELECT d.id,
           d.import_id,
           d.full_name,
           d.email,
           d.email_normalized,
           d.job_role,
           d.city,
           d.duplicate_source,
           d.created_at,
           i.file_name
    FROM duplicate_removals d
    LEFT JOIN import_logs i ON i.id = d.import_id
    ${whereClause}
    ORDER BY d.created_at DESC, d.id DESC
    LIMIT $${params.length + 1} OFFSET $${params.length + 2}
  `;

  const [countResult, dataResult] = await Promise.all([
    db.query(countSql, params),
    db.query(dataSql, [...params, limit, offset]),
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

async function listInvalidEmailApplicants({ search = '', page = 1, limit = 10 } = {}) {
  return listApplicants({
    search,
    city: '',
    emailStatus: 'invalid',
    page,
    limit,
    sortBy: 'created_at',
    sortOrder: 'desc',
    includeEmailSearch: true,
  });
}

async function deleteApplicantById(id) {
  const result = await db.query(
    'DELETE FROM applicants WHERE id = $1 RETURNING id, full_name, email',
    [id]
  );

  if (result.rowCount === 0) {
    throw new ApiError(404, 'APPLICANT_NOT_FOUND', `Applicant with ID ${id} was not found.`);
  }

  return result.rows[0];
}

module.exports = {
  importApplicantsFromCsv,
  listApplicants,
  listDuplicateRemovals,
  listInvalidEmailApplicants,
  getApplicantsForExport,
  getDistinctCities,
  getDashboardStats,
  deleteApplicantById,
};
