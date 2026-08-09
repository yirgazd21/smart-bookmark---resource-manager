const validateBody = (validateFn) => {
  return (req, res, next) => {
    const { errors, isValid } = validateFn(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        code: 'VALIDATION_ERROR',
        errors
      });
    }
    next();
  };
};

module.exports = {
  validateBody
};
