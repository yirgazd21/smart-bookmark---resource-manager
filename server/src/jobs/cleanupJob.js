const cron = require('node-cron');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');

const initCleanupJob = () => {
  // Run once daily at 2 AM
  cron.schedule('0 0 2 * * *', async () => {
    console.log('[CleanupJob] Running database cleanups...');
    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      // Clean read notifications older than 30 days
      const clearedNotifications = await Notification.deleteMany({
        isRead: true,
        createdAt: { $lt: thirtyDaysAgo }
      });

      // Clean activity logs older than 30 days
      const clearedLogs = await ActivityLog.deleteMany({
        createdAt: { $lt: thirtyDaysAgo }
      });

      console.log(`[CleanupJob] Completed database cleanups. Cleared ${clearedNotifications.deletedCount} read notifications and ${clearedLogs.deletedCount} activity logs.`);
    } catch (err) {
      console.error('[CleanupJob] Cleanup failed:', err.message);
    }
  });

  console.log('[Jobs] Database cleanup job scheduled daily at 2:00 AM.');
};

module.exports = initCleanupJob;
