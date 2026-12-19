const app = require('./app');
const config = require('./config/env');
const { testConnection, closePool } = require('./config/db');

let server;

async function startServer() {
  try {
    const dbInfo = await testConnection();
    console.log(
      `[PostgreSQL] Connected to "${dbInfo.database_name}" at ${config.db.host}:${config.db.port}`
    );
  } catch (err) {
    console.warn(
      `[PostgreSQL] Initial connection warning: ${err.message}. API will still start and return clear 503 DB errors until PostgreSQL is reachable.`
    );
  }

  server = app.listen(config.port, '0.0.0.0', () => {
    console.log(
      `[Server] Job Applicant Tracker API running at http://0.0.0.0:${config.port}/api (${config.nodeEnv})`
    );
  });
}

async function shutdown(signal) {
  console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await closePool();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
