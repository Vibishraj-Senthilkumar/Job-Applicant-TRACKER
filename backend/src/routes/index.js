const express = require('express');
const healthRoutes = require('./healthRoutes');
const applicantRoutes = require('./applicantRoutes');
const importRoutes = require('./importRoutes');

const router = express.Router();

router.use('/health', healthRoutes);
router.use('/applicants', applicantRoutes);
router.use('/imports', importRoutes);

module.exports = router;
