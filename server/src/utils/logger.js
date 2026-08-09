const env = require('../config/env');

const info = (message, ...args) => {
  console.log(`[INFO] ${new Date().toISOString()}: ${message}`, ...args);
};

const warn = (message, ...args) => {
  console.warn(`[WARN] ${new Date().toISOString()}: ${message}`, ...args);
};

const error = (message, ...args) => {
  console.error(`[ERROR] ${new Date().toISOString()}: ${message}`, ...args);
};

const debug = (message, ...args) => {
  if (env.NODE_ENV === 'development') {
    console.log(`[DEBUG] ${new Date().toISOString()}: ${message}`, ...args);
  }
};

module.exports = {
  info,
  warn,
  error,
  debug
};
