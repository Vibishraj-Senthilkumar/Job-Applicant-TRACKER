/**
 * Dedicated duplicate email detection service.
 *
 * Works in two explicit, auditable stages:
 *   1. In-file deduplication using normalized email addresses (before DB writes).
 *   2. Against-database deduplication inside the active PostgreSQL transaction.
 *
 * Retains full metadata for every removed duplicate (name, email, role, city, source)
 * so the HR dashboard can display exactly who was removed.
 *
 * Blank/null normalized emails are intentionally excluded from duplicate matching
 * so multiple applicants with missing emails are flagged as invalid rather than
 * collapsed into false duplicates.
 */

const DB_LOOKUP_CHUNK_SIZE = 500;

function toDuplicateRecord(record, duplicateSource) {
  return {
    full_name: record.full_name,
    email: record.email,
    email_normalized: record.email_normalized,
    job_role: record.job_role || null,
    city: record.city || null,
    duplicate_source: duplicateSource,
  };
}

/**
 * Removes duplicate emails within a single parsed CSV batch.
 * Assumes each row already carries normalized email metadata from `emailUtils.inspectEmail`.
 */
function deduplicateInMemory(records) {
  const seenNormalizedEmails = new Set();
  const uniqueRecords = [];
  const duplicateInFileRecords = [];
  let duplicateInFileCount = 0;
  let invalidEmailCount = 0;

  for (const record of records) {
    const normalized = record.email_normalized;

    if (normalized !== null && seenNormalizedEmails.has(normalized)) {
      duplicateInFileCount += 1;
      duplicateInFileRecords.push(toDuplicateRecord(record, 'in_file'));
      continue;
    }

    if (normalized !== null) {
      seenNormalizedEmails.add(normalized);
    }

    if (!record.is_email_valid) {
      invalidEmailCount += 1;
    }

    uniqueRecords.push(record);
  }

  return {
    uniqueRecords,
    duplicateInFileCount,
    duplicateInFileRecords,
    duplicateInFileEmails: duplicateInFileRecords.slice(0, 25).map((r) => r.email_normalized),
    invalidEmailCount,
  };
}

/**
 * Looks up which normalized emails already exist in PostgreSQL.
 * Queries in chunks to stay well below parameter limits on large CSV imports.
 */
async function findExistingNormalizedEmails(client, normalizedEmails) {
  const existing = new Set();
  if (!normalizedEmails.length) {
    return existing;
  }

  for (let i = 0; i < normalizedEmails.length; i += DB_LOOKUP_CHUNK_SIZE) {
    const chunk = normalizedEmails.slice(i, i + DB_LOOKUP_CHUNK_SIZE);
    const result = await client.query(
      'SELECT email_normalized FROM applicants WHERE email_normalized = ANY($1::text[])',
      [chunk]
    );

    for (const row of result.rows) {
      if (row.email_normalized) {
        existing.add(row.email_normalized);
      }
    }
  }

  return existing;
}

/**
 * Splits in-file-unique records into insertable records vs pre-existing DB duplicates.
 */
async function partitionAgainstDatabase(client, uniqueRecords) {
  const candidateEmails = uniqueRecords
    .map((row) => row.email_normalized)
    .filter((email) => email !== null);

  const existingEmails = await findExistingNormalizedEmails(client, candidateEmails);

  const recordsToInsert = [];
  const duplicateInDbRecords = [];
  let duplicateInDbCount = 0;

  for (const record of uniqueRecords) {
    if (record.email_normalized !== null && existingEmails.has(record.email_normalized)) {
      duplicateInDbCount += 1;
      duplicateInDbRecords.push(toDuplicateRecord(record, 'in_database'));
      continue;
    }
    recordsToInsert.push(record);
  }

  return {
    recordsToInsert,
    duplicateInDbCount,
    duplicateInDbRecords,
    duplicateInDbEmails: duplicateInDbRecords.slice(0, 25).map((r) => r.email_normalized),
  };
}

/**
 * Computes exact, reconciled duplicate metrics and removed/invalid details for the import summary.
 */
function buildDuplicateSummary({
  totalRows,
  insertedCount,
  duplicateInFileCount,
  duplicateInDbCount,
  invalidEmailCount,
  duplicateInFileRecords = [],
  duplicateInDbRecords = [],
  invalidEmailRecords = [],
}) {
  const totalDuplicateCount = duplicateInFileCount + duplicateInDbCount;
  const allRemovedDuplicates = [...duplicateInFileRecords, ...duplicateInDbRecords];

  return {
    totalRows,
    insertedCount,
    duplicateInFileCount,
    duplicateInDbCount,
    totalDuplicateCount,
    invalidEmailCount,
    duplicateEmailSamples: {
      inFile: duplicateInFileRecords.slice(0, 25).map((r) => r.email_normalized),
      inDatabase: duplicateInDbRecords.slice(0, 25).map((r) => r.email_normalized),
    },
    removedDuplicates: allRemovedDuplicates.slice(0, 100),
    invalidEmails: invalidEmailRecords.slice(0, 100),
  };
}

module.exports = {
  toDuplicateRecord,
  deduplicateInMemory,
  findExistingNormalizedEmails,
  partitionAgainstDatabase,
  buildDuplicateSummary,
};
