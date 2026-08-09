const express = require('express');
const { getImportPreview, confirmImport } = require('../controllers/importController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authMiddleware);

router.post('/preview', getImportPreview);
router.post('/confirm', confirmImport);

module.exports = router;
