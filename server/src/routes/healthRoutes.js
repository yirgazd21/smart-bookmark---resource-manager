const express = require('express');
const { getBrokenBookmarks, deleteBrokenBookmarks } = require('../controllers/healthController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Apply authentication middleware to all health routes
router.use(authMiddleware);

router.route('/broken')
  .get(getBrokenBookmarks)
  .delete(deleteBrokenBookmarks);

module.exports = router;
