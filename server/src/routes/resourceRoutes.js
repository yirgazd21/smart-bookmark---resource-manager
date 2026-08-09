const express = require('express');
const { getResources, getResourceById, saveResource } = require('../controllers/resourceController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', getResources);
router.get('/:id', getResourceById);
router.post('/:id/save', authMiddleware, saveResource);

module.exports = router;
