const axios = require('axios');
const Bookmark = require('../models/Bookmark');
const Notification = require('../models/Notification');
const { URL } = require('url');

/**
 * Perform a health check on a single bookmark URL
 * @param {object} bookmark 
 */
const checkBookmarkHealth = async (bookmark) => {
  try {
    const parsed = new URL(bookmark.url);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return 'unknown';
    }

    const config = {
      timeout: 5000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) BookmarkHealthChecker/1.0'
      },
      validateStatus: (status) => true // Don't throw on error status codes
    };

    // Try HEAD request first (lightweight)
    let response;
    try {
      response = await axios.head(bookmark.url, config);
    } catch (e) {
      // Fallback to GET if HEAD fails
      response = await axios.get(bookmark.url, config);
    }

    let status = 'working';
    if (response.status >= 300 && response.status < 400) {
      status = 'redirected';
    } else if (response.status >= 400) {
      status = 'broken';
    }

    return status;
  } catch (error) {
    return 'broken';
  }
};

/**
 * Process a batch of bookmarks to verify link health
 * @param {number} batchSize 
 */
const runBatchHealthCheck = async (batchSize = 20) => {
  console.log(`[HealthJob] Starting link health check job (Batch size: ${batchSize})...`);
  try {
    // Find bookmarks sorted by updatedAt (older checks first) or that have never been checked
    const bookmarks = await Bookmark.find({})
      .sort({ updatedAt: 1 })
      .limit(batchSize);

    if (bookmarks.length === 0) {
      console.log('[HealthJob] No bookmarks found to check.');
      return;
    }

    const domainDelayMap = {}; // Domain tracker to prevent rapid subsequent hits
    const results = { working: 0, redirected: 0, broken: 0, unknown: 0 };

    for (const bookmark of bookmarks) {
      try {
        const parsed = new URL(bookmark.url);
        const domain = parsed.hostname;

        // Simple delay to avoid hammering the same domain
        if (domainDelayMap[domain]) {
          // Wait 500ms if we hit the same domain in this batch
          await new Promise((resolve) => setTimeout(resolve, 500));
        }
        domainDelayMap[domain] = true;

        const newStatus = await checkBookmarkHealth(bookmark);
        results[newStatus]++;

        // If status changed to broken, trigger a user notification
        if (newStatus === 'broken' && bookmark.healthStatus !== 'broken') {
          await Notification.create({
            userId: bookmark.userId,
            title: 'Broken Bookmark Link Detected',
            message: `Your bookmark "${bookmark.title}" (${bookmark.url}) appears to be unreachable.`,
            type: 'warning'
          });
        }

        bookmark.healthStatus = newStatus;
        // Trigger save to update updatedAt timestamp
        await bookmark.save();
      } catch (err) {
        console.error(`[HealthJob] Error checking bookmark ${bookmark._id}: ${err.message}`);
      }
    }

    console.log(`[HealthJob] Batch health check completed. Results:`, results);
  } catch (error) {
    console.error(`[HealthJob] Health check job failed: ${error.message}`);
  }
};

module.exports = {
  checkBookmarkHealth,
  runBatchHealthCheck
};
