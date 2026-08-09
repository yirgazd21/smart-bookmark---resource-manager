const express = require('express');
const { searchBookmarks } = require('../controllers/searchController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', authMiddleware, searchBookmarks);

module.exports = router;
