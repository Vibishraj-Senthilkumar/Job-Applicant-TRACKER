const { sendSuccess } = require('../utils/apiResponse');
const importLogService = require('../services/importLogService');

function parsePositiveInt(value, fallback, { min = 1, max = 100 } = {}) {
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed) || parsed < min) return fallback;
  return Math.min(parsed, max);
}

async function listImports(req, res, next) {
  try {
    const page = parsePositiveInt(req.query.page, 1, { min: 1, max: 10000 });
    const limit = parsePositiveInt(req.query.limit, 10, { min: 1, max: 50 });

    const { items, meta } = await importLogService.listImportLogs({ page, limit });
    return sendSuccess(res, {
      message: 'Import history fetched successfully.',
      data: items,
      meta,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listImports,
};
