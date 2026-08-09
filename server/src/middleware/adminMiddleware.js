const admin = (req, res, next) => {
  if (req.user && req.user.role === 'ADMIN') {
    next();
  } else {
    const error = new Error('Access denied. Admin authorization required.');
    error.statusCode = 403;
    error.code = 'FORBIDDEN_ACCESS';
    next(error);
  }
};

module.exports = admin;
