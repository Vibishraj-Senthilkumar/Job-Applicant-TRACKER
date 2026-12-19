const express = require('express');
const { listImports } = require('../controllers/importController');

const router = express.Router();

router.get('/', listImports);

module.exports = router;
