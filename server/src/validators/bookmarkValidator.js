const validator = require('validator');

const validateBookmarkInput = (data) => {
  const errors = {};

  const url = typeof data.url === 'string' ? data.url.trim() : '';
  const title = typeof data.title === 'string' ? data.title.trim() : '';

  if (validator.isEmpty(url)) {
    errors.url = 'URL is required';
  } else if (!validator.isURL(url, { require_protocol: false })) {
    errors.url = 'Invalid URL format';
  }

  if (data.title !== undefined && validator.isEmpty(title)) {
    errors.title = 'Title cannot be empty';
  }

  return {
    errors,
    isValid: Object.keys(errors).length === 0
  };
};

module.exports = {
  validateBookmarkInput
};
