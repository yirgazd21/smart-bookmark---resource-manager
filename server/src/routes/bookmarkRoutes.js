const express = require('express');
const {
  getBookmarks,
  getBookmarkById,
  createBookmark,
  updateBookmark,
  deleteBookmark,
  getAiSuggestions
} = require('../controllers/bookmarkController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Apply authentication middleware to all bookmark routes
router.use(authMiddleware);

router.post('/ai-suggest', getAiSuggestions);

router.route('/')
  .get(getBookmarks)
  .post(createBookmark);

router.route('/:id')
  .get(getBookmarkById)
  .patch(updateBookmark)
  .delete(deleteBookmark);

module.exports = router;
