const { parse } = require('csv-parse/sync');
const ApiError = require('../utils/ApiError');
const { inspectEmail } = require('../utils/emailUtils');
const { toCsvRow } = require('../utils/csvSanitizer');

const REQUIRED_COLUMNS = ['full_name', 'email', 'job_role', 'city'];

const HEADER_ALIASES = {
  full_name: ['full_name', 'fullname', 'name', 'applicant_name', 'candidate_name'],
  email: ['email', 'email_address', 'e_mail', 'mail'],
  job_role: ['job_role', 'role', 'position', 'job_title', 'title', 'designation'],
  city: ['city', 'location', 'town'],
  phone: ['phone', 'phone_number', 'mobile', 'contact', 'contact_number'],
  experience_years: ['experience_years', 'experience', 'years_experience', 'exp_years', 'yoe'],
  skills: ['skills', 'skill_set', 'technologies', 'tech_stack'],
  status: ['status', 'stage', 'application_status'],
};

const ALLOWED_STATUSES = new Map([
  ['new', 'New'],
  ['reviewed', 'Reviewed'],
  ['shortlisted', 'Shortlisted'],
  ['interview', 'Interview'],
  ['hired', 'Hired'],
  ['rejected', 'Rejected'],
]);

function normalizeHeaderName(rawHeader) {
  return String(rawHeader ?? '')
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
}

function buildHeaderMap(rawHeaders) {
  const normalizedHeaders = rawHeaders.map(normalizeHeaderName);
  const resolved = {};

  for (const [canonical, aliases] of Object.entries(HEADER_ALIASES)) {
    const matchedIndex = normalizedHeaders.findIndex((h) => aliases.includes(h));
    if (matchedIndex !== -1) {
      resolved[canonical] = rawHeaders[matchedIndex];
    }
  }

  return resolved;
}

function parseExperienceYears(rawValue) {
  const trimmed = String(rawValue ?? '').trim();
  if (!trimmed) return null;
  const parsed = Number.parseFloat(trimmed);
  if (Number.isNaN(parsed) || parsed < 0 || parsed > 80) {
    return null;
  }
  return Math.round(parsed * 10) / 10;
}

function normalizeStatus(rawValue) {
  const trimmed = String(rawValue ?? '').trim().toLowerCase();
  return ALLOWED_STATUSES.get(trimmed) || 'New';
}

function truncate(value, maxLength) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLength);
}

/**
 * Strictly parses a CSV buffer, checks for empty/malformed content,
 * validates required columns, and normalizes rows (including email inspection).
 */
function parseAndValidateCsv(fileBuffer) {
  if (!fileBuffer || fileBuffer.length === 0) {
    throw new ApiError(400, 'EMPTY_FILE', 'The uploaded CSV file is empty.');
  }

  // Detect obvious binary files mistakenly renamed with a .csv extension
  if (fileBuffer.includes(0x00)) {
    throw new ApiError(
      400,
      'INVALID_CSV_FORMAT',
      'The uploaded file appears to be binary or corrupted, not a valid UTF-8 CSV file.'
    );
  }

  const rawContent = fileBuffer.toString('utf8').replace(/^\uFEFF/, '');
  if (rawContent.trim().length === 0) {
    throw new ApiError(400, 'EMPTY_FILE', 'The uploaded CSV file contains no readable data.');
  }

  let parsedRows;
  let capturedHeaders = [];

  try {
    parsedRows = parse(rawContent, {
      columns: (headers) => {
        capturedHeaders = headers;
        return headers;
      },
      skip_empty_lines: true,
      trim: true,
      bom: true,
      relax_column_count: false,
    });
  } catch (err) {
    const lineInfo = err.lines ? ` near line ${err.lines}` : '';
    throw new ApiError(
      400,
      'MALFORMED_CSV',
      `Malformed CSV file${lineInfo}: ${err.message}`,
      { code: err.code || null, line: err.lines || null }
    );
  }

  if (!capturedHeaders.length || capturedHeaders.every((h) => !String(h).trim())) {
    throw new ApiError(
      400,
      'MISSING_HEADERS',
      'The CSV file is missing a header row.'
    );
  }

  const headerMap = buildHeaderMap(capturedHeaders);
  const missingColumns = REQUIRED_COLUMNS.filter((col) => !headerMap[col]);

  if (missingColumns.length > 0) {
    throw new ApiError(
      400,
      'MISSING_COLUMNS',
      `The uploaded CSV is missing required column(s): ${missingColumns.join(', ')}.`,
      missingColumns
    );
  }

  if (parsedRows.length === 0) {
    throw new ApiError(
      400,
      'NO_DATA_ROWS',
      'The CSV file contains headers only and has no applicant rows to import.'
    );
  }

  const records = [];
  const rowErrors = [];

  parsedRows.forEach((rawRow, idx) => {
    const csvLineNumber = idx + 2; // 1-based header + 1-based row index
    const fullName = truncate(rawRow[headerMap.full_name], 150);
    const jobRole = truncate(rawRow[headerMap.job_role], 150);
    const city = truncate(rawRow[headerMap.city], 100);

    const missingFields = [];
    if (!fullName) missingFields.push('full_name');
    if (!jobRole) missingFields.push('job_role');
    if (!city) missingFields.push('city');

    if (missingFields.length > 0) {
      rowErrors.push(
        `Row ${csvLineNumber}: missing required value(s) for ${missingFields.join(', ')}.`
      );
      return;
    }

    const emailInfo = inspectEmail(rawRow[headerMap.email]);

    records.push({
      full_name: fullName,
      email: emailInfo.rawEmail ? emailInfo.rawEmail.slice(0, 255) : null,
      email_normalized: emailInfo.normalizedEmail ? emailInfo.normalizedEmail.slice(0, 255) : null,
      is_email_valid: emailInfo.isValid,
      email_issue: emailInfo.issue,
      phone: headerMap.phone ? truncate(rawRow[headerMap.phone], 50) : null,
      job_role: jobRole,
      city,
      experience_years: headerMap.experience_years
        ? parseExperienceYears(rawRow[headerMap.experience_years])
        : null,
      skills: headerMap.skills ? truncate(rawRow[headerMap.skills], 1000) : null,
      status: headerMap.status ? normalizeStatus(rawRow[headerMap.status]) : 'New',
    });
  });

  if (rowErrors.length > 0) {
    throw new ApiError(
      400,
      'INVALID_ROW_DATA',
      `CSV validation failed on ${rowErrors.length} row(s). Please fix the rows and re-upload.`,
      rowErrors.slice(0, 20)
    );
  }

  return {
    records,
    totalRows: parsedRows.length,
    detectedColumns: Object.keys(headerMap),
  };
}

/**
 * Converts applicant DB rows into a safe, downloadable CSV string.
 */
function generateApplicantsCsv(rows) {
  const headers = [
    'ID',
    'Full Name',
    'Email',
    'Email Valid',
    'Email Issue',
    'Phone',
    'Job Role',
    'City',
    'Experience (Years)',
    'Skills',
    'Status',
    'Created At',
  ];

  const lines = [toCsvRow(headers)];

  for (const row of rows) {
    lines.push(
      toCsvRow([
        row.id,
        row.full_name,
        row.email || '',
        row.is_email_valid ? 'Valid' : 'Invalid',
        row.email_issue || '',
        row.phone || '',
        row.job_role,
        row.city,
        row.experience_years ?? '',
        row.skills || '',
        row.status,
        row.created_at ? new Date(row.created_at).toISOString() : '',
      ])
    );
  }

  return `${lines.join('\r\n')}\r\n`;
}

module.exports = {
  REQUIRED_COLUMNS,
  parseAndValidateCsv,
  generateApplicantsCsv,
};
