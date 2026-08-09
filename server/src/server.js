const app = require('./app');
const env = require('./config/env');
const connectDB = require('./config/database');

// Handle uncaught exception
process.on('uncaughtException', (err) => {
  console.error(`[UNCAUGHT EXCEPTION]: ${err.name} - ${err.message}`);
  console.error(err.stack);
  console.log('Shutting down server...');
  process.exit(1);
});

// Connect to Database
connectDB();

// Initialize Background Cron Jobs
const initLinkHealthJob = require('./jobs/linkHealthJob');
const initCleanupJob = require('./jobs/cleanupJob');
const initMetadataJob = require('./jobs/metadataJob');
initLinkHealthJob();
initCleanupJob();
initMetadataJob();

// Start Server
const server = app.listen(env.PORT, () => {
  console.log(`[Server] SmartBookmark API running on port ${env.PORT} in ${env.NODE_ENV} mode`);
});

// Handle unhandled promise rejection
process.on('unhandledRejection', (err) => {
  console.error(`[UNHANDLED REJECTION]: ${err.name} - ${err.message}`);
  console.error(err.stack);
  console.log('Shutting down server...');
  server.close(() => {
    process.exit(1);
  });
});
