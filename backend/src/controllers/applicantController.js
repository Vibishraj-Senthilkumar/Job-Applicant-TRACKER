const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/apiResponse');
const applicantService = require('../services/applicantService');
const { generateApplicantsCsv } = require('../services/csvService');

function parsePositiveInt(value, fallback, { min = 1, max = 100 } = {}) {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed) || parsed < min) {
    return fallback;
  }
  return Math.min(parsed, max);
}

function normalizeEmailStatus(value) {
  const normalized = String(value || 'all').toLowerCase();
  if (normalized === 'valid' || normalized === 'invalid') {
    return normalized;
  }
  return 'all';
}

async function listApplicants(req, res, next) {
  try {
    const page = parsePositiveInt(req.query.page, 1, { min: 1, max: 100000 });
    const limit = parsePositiveInt(req.query.limit, 15, { min: 1, max: 100 });
    const search = String(req.query.search || '');
    const city = String(req.query.city || '');
    const emailStatus = normalizeEmailStatus(req.query.emailStatus);
    const sortBy = String(req.query.sortBy || 'created_at');
    const sortOrder = String(req.query.sortOrder || 'desc');

    const { items, meta } = await applicantService.listApplicants({
      search,
      city,
      emailStatus,
      page,
      limit,
      sortBy,
      sortOrder,
    });

    return sendSuccess(res, {
      message: 'Applicants fetched successfully.',
      data: items,
      meta,
    });
  } catch (err) {
    return next(err);
  }
}

async function getStats(req, res, next) {
  try {
    const stats = await applicantService.getDashboardStats();
    return sendSuccess(res, {
      message: 'Dashboard statistics fetched successfully.',
      data: stats,
    });
  } catch (err) {
    return next(err);
  }
}

async function getCities(req, res, next) {
  try {
    const cities = await applicantService.getDistinctCities();
    return sendSuccess(res, {
      message: 'Cities fetched successfully.',
      data: cities,
    });
  } catch (err) {
    return next(err);
  }
}

async function importCsv(req, res, next) {
  try {
    const report = await applicantService.importApplicantsFromCsv({
      fileBuffer: req.file.buffer,
      fileName: req.file.originalname,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: `CSV processed successfully. Inserted ${report.insertedCount} record(s) and removed ${report.totalDuplicateCount} duplicate(s).`,
      data: report,
    });
  } catch (err) {
    return next(err);
  }
}

async function exportCsv(req, res, next) {
  try {
    const search = String(req.query.search || '');
    const city = String(req.query.city || '');

    // Always export only candidates with valid email addresses
    const rows = await applicantService.getApplicantsForExport({
      search,
      city,
      emailStatus: 'valid',
    });

    const csvContent = generateApplicantsCsv(rows);
    const timestamp = new Date().toISOString().slice(0, 10);
    const filename = `valid_applicants_export_${timestamp}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('X-Export-Row-Count', String(rows.length));
    return res.status(200).send(`\uFEFF${csvContent}`);
  } catch (err) {
    return next(err);
  }
}

async function listDuplicates(req, res, next) {
  try {
    const page = parsePositiveInt(req.query.page, 1, { min: 1, max: 100000 });
    const limit = parsePositiveInt(req.query.limit, 10, { min: 1, max: 100 });
    const search = String(req.query.search || '');
    const rawSource = String(req.query.source || 'all').toLowerCase();
    const source = rawSource === 'in_file' || rawSource === 'in_database' ? rawSource : 'all';
    const rawImportId = req.query.importId ? Number.parseInt(req.query.importId, 10) : null;
    const importId = Number.isInteger(rawImportId) && rawImportId > 0 ? rawImportId : null;

    const { items, meta } = await applicantService.listDuplicateRemovals({
      search,
      source,
      importId,
      page,
      limit,
    });

    return sendSuccess(res, {
      message: 'Removed duplicate records fetched successfully.',
      data: items,
      meta,
    });
  } catch (err) {
    return next(err);
  }
}

async function listInvalidEmails(req, res, next) {
  try {
    const page = parsePositiveInt(req.query.page, 1, { min: 1, max: 100000 });
    const limit = parsePositiveInt(req.query.limit, 10, { min: 1, max: 100 });
    const search = String(req.query.search || '');

    const { items, meta } = await applicantService.listInvalidEmailApplicants({
      search,
      page,
      limit,
    });

    return sendSuccess(res, {
      message: 'Invalid email records fetched successfully.',
      data: items,
      meta,
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteApplicant(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      throw new ApiError(400, 'INVALID_ID', 'Applicant ID must be a positive integer.');
    }

    const deleted = await applicantService.deleteApplicantById(id);
    return sendSuccess(res, {
      message: 'Applicant deleted successfully.',
      data: deleted,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listApplicants,
  listDuplicates,
  listInvalidEmails,
  getStats,
  getCities,
  importCsv,
  exportCsv,
  deleteApplicant,
};
