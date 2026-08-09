const express = require('express');
const { register, login, logout, me, refresh } = require('../controllers/authController');

const authMiddleware = require('../middleware/authMiddleware');
const { authLimiter } = require('../middleware/rateLimitMiddleware');
const { validateBody } = require('../middleware/validationMiddleware');
const { validateRegisterInput, validateLoginInput } = require('../validators/authValidator');

const router = express.Router();

router.post('/register', authLimiter, validateBody(validateRegisterInput), register);
router.post('/login', authLimiter, validateBody(validateLoginInput), login);
router.post('/logout', authMiddleware, logout);
router.get('/me', authMiddleware, me);
router.post('/refresh', refresh);

module.exports = router;
