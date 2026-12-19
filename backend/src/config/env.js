const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function parseBoolean(value, defaultValue = false) {
  if (value === undefined || value === null || value === '') {
    return defaultValue;
  }
  return String(value).toLowerCase() === 'true';
}

function parsePositiveInt(value, defaultValue, name) {
  if (value === undefined || value === null || value === '') {
    return defaultValue;
  }
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed) || parsed <= 0) {
    throw new Error(`Invalid environment variable ${name}: expected a positive integer.`);
  }
  return parsed;
}

const databaseUrl = (process.env.DATABASE_URL || '').trim() || null;
const urlRequiresSsl = Boolean(databaseUrl && /sslmode=require/i.test(databaseUrl));

const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parsePositiveInt(process.env.PORT, 5000, 'PORT'),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  db: {
    connectionString: databaseUrl,
    host: process.env.DB_HOST || 'localhost',
    port: parsePositiveInt(process.env.DB_PORT, 5432, 'DB_PORT'),
    database: process.env.DB_NAME || 'job_applicant_tracker',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD ?? '',
    ssl: parseBoolean(process.env.DB_SSL, urlRequiresSsl),
  },
  upload: {
    maxFileSizeBytes:
      parsePositiveInt(process.env.MAX_UPLOAD_SIZE_MB, 10, 'MAX_UPLOAD_SIZE_MB') * 1024 * 1024,
  },
};

module.exports = config;
