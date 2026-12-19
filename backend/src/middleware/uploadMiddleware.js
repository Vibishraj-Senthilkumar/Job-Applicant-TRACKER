const multer = require('multer');
const path = require('path');
const config = require('../config/env');
const ApiError = require('../utils/ApiError');

const ALLOWED_MIME_TYPES = new Set([
  'text/csv',
  'text/comma-separated-values',
  'application/csv',
  'application/x-csv',
  'application/vnd.ms-excel',
  'text/plain',
  'application/octet-stream',
]);

const storage = multer.memoryStorage();

function csvFileFilter(req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const isCsvExt = ext === '.csv';
  const isAllowedMime = ALLOWED_MIME_TYPES.has(file.mimetype);

  if (!isCsvExt || !isAllowedMime) {
    return cb(
      new ApiError(
        400,
        'INVALID_FILE_TYPE',
        'Invalid file type. Please upload a valid .csv file.'
      )
    );
  }

  return cb(null, true);
}

const upload = multer({
  storage,
  fileFilter: csvFileFilter,
  limits: {
    fileSize: config.upload.maxFileSizeBytes,
    files: 1,
  },
});

function uploadSingleCsv(req, res, next) {
  upload.single('file')(req, res, (err) => {
    if (err) {
      return next(err);
    }
    if (!req.file) {
      return next(
        new ApiError(400, 'FILE_REQUIRED', 'Please select a CSV file to upload.')
      );
    }
    return next();
  });
}

module.exports = {
  uploadSingleCsv,
};
