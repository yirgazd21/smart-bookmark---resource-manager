const express = require('express');
const {
  getDashboardStats,
  getUsers,
  createPlatformResource,
  updatePlatformResource,
  deletePlatformResource,
  createCategory,
  updateCategory,
  deleteCategory
} = require('../controllers/adminController');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');

const router = express.Router();

// Apply auth and admin checks to all admin endpoints
router.use(authMiddleware);
router.use(adminMiddleware);

router.get('/stats', getDashboardStats);
router.get('/users', getUsers);

router.route('/resources')
  .post(createPlatformResource);

router.route('/resources/:id')
  .patch(updatePlatformResource)
  .delete(deletePlatformResource);

router.route('/categories')
  .post(createCategory);

router.route('/categories/:id')
  .patch(updateCategory)
  .delete(deleteCategory);

module.exports = router;
