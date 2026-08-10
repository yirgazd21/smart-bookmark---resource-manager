const express = require('express');
const { searchBookmarks, aiChatBookmarks } = require('../controllers/searchController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', authMiddleware, searchBookmarks);
router.post('/ai-chat', authMiddleware, aiChatBookmarks);

module.exports = router;
