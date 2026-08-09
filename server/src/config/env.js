const dotenv = require('dotenv');
const path = require('path');

// Load environment variables from .env file
dotenv.config({ path: path.join(__dirname, '../../.env') });

const requiredEnv = ['JWT_SECRET', 'JWT_REFRESH_SECRET'];

for (const env of requiredEnv) {
  if (!process.env[env]) {
    console.warn(`[WARNING]: Missing environment variable: ${env}. Using default fallback for development.`);
    // Set fallback for dev convenience, but warn.
    process.env[env] = `fallback_dev_${env.toLowerCase()}_value`;
  }
}

module.exports = {
  PORT: process.env.PORT || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/smartbookmark',
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
  JWT_ACCESS_EXPIRE: process.env.JWT_ACCESS_EXPIRE || '15m',
  JWT_REFRESH_EXPIRE: process.env.JWT_REFRESH_EXPIRE || '7d',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  AI_API_KEY: process.env.AI_API_KEY || ''
};
