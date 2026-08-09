const validator = require('validator');

const validateCollectionInput = (data) => {
  const errors = {};

  const name = typeof data.name === 'string' ? data.name.trim() : '';

  if (validator.isEmpty(name)) {
    errors.name = 'Collection name is required';
  } else if (!validator.isLength(name, { min: 2, max: 50 })) {
    errors.name = 'Collection name must be between 2 and 50 characters';
  }

  return {
    errors,
    isValid: Object.keys(errors).length === 0
  };
};

module.exports = {
  validateCollectionInput
};
