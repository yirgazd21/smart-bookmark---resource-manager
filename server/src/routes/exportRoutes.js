const express = require('express');
const { exportBookmarks } = require('../controllers/exportController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', authMiddleware, exportBookmarks);

module.exports = router;
