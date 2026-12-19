const db = require('../config/db');
const { sendSuccess } = require('../utils/apiResponse');

async function getHealth(req, res, next) {
  try {
    const info = await db.testConnection();
    return sendSuccess(res, {
      message: 'API and PostgreSQL database are healthy.',
      data: {
        status: 'ok',
        database: info.database_name,
        serverTime: info.server_time,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getHealth,
};
