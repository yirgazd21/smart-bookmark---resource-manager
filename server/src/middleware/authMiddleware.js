const User = require('../models/User');
const { verifyAccessToken } = require('../utils/jwt');

const protect = async (req, res, next) => {
  let token;

  // Check if token exists in Authorization header
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    const error = new Error('Not authorized to access this route. No token provided.');
    error.statusCode = 401;
    error.code = 'NOT_AUTHORIZED';
    return next(error);
  }

  try {
    // Verify token
    const decoded = verifyAccessToken(token);
    if (!decoded) {
      const error = new Error('Token verification failed or token has expired.');
      error.statusCode = 401;
      error.code = 'INVALID_TOKEN';
      return next(error);
    }

    // Check if user still exists in database
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      const error = new Error('The user belonging to this token no longer exists.');
      error.statusCode = 401;
      error.code = 'USER_NOT_FOUND';
      return next(error);
    }

    // Attach user payload to request context
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = protect;
