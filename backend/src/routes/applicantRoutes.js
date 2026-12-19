const express = require('express');
const applicantController = require('../controllers/applicantController');
const { uploadSingleCsv } = require('../middleware/uploadMiddleware');

const router = express.Router();

// Static routes must precede parameterized /:id route
router.get('/stats', applicantController.getStats);
router.get('/cities', applicantController.getCities);
router.get('/duplicates', applicantController.listDuplicates);
router.get('/invalid-emails', applicantController.listInvalidEmails);
router.get('/export', applicantController.exportCsv);
router.post('/import', uploadSingleCsv, applicantController.importCsv);

router.get('/', applicantController.listApplicants);
router.delete('/:id', applicantController.deleteApplicant);

module.exports = router;
