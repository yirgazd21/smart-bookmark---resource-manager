const validator = require('validator');

const validateUserInput = (data) => {
  const errors = {};

  const email = typeof data.email === 'string' ? data.email.trim() : '';
  const username = typeof data.username === 'string' ? data.username.trim() : '';

  if (data.email !== undefined && !validator.isEmail(email)) {
    errors.email = 'Invalid email format';
  }

  if (data.username !== undefined && !validator.isLength(username, { min: 3, max: 30 })) {
    errors.username = 'Username must be between 3 and 30 characters';
  }

  return {
    errors,
    isValid: Object.keys(errors).length === 0
  };
};

module.exports = {
  validateUserInput
};
