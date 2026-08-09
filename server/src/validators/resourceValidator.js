const validator = require('validator');

const validateResourceInput = (data) => {
  const errors = {};

  const title = typeof data.title === 'string' ? data.title.trim() : '';
  const url = typeof data.url === 'string' ? data.url.trim() : '';
  const category = typeof data.category === 'string' ? data.category.trim() : '';

  if (validator.isEmpty(title)) {
    errors.title = 'Title is required';
  }

  if (validator.isEmpty(url)) {
    errors.url = 'URL is required';
  } else if (!validator.isURL(url)) {
    errors.url = 'Invalid URL format';
  }

  if (validator.isEmpty(category)) {
    errors.category = 'Category is required';
  }

  return {
    errors,
    isValid: Object.keys(errors).length === 0
  };
};

module.exports = {
  validateResourceInput
};
