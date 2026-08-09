const cron = require('node-cron');
const { runBatchHealthCheck } = require('../services/linkHealthService');
const env = require('../config/env');

const initLinkHealthJob = () => {
  // Cron schedule: Run every 6 hours
  // Format: second minute hour day-of-month month day-of-week
  const schedule = env.NODE_ENV === 'development' ? '0 0 */6 * * *' : '0 0 */12 * * *';
  
  cron.schedule(schedule, async () => {
    try {
      // Process a batch of 30 bookmarks
      await runBatchHealthCheck(30);
    } catch (err) {
      console.error('[HealthCronJob] Cron execution failed:', err.message);
    }
  });

  console.log(`[Jobs] Link Health check cron scheduled to run every ${env.NODE_ENV === 'development' ? '6' : '12'} hours.`);
};

module.exports = initLinkHealthJob;
