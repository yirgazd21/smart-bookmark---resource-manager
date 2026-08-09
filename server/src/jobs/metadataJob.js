const cron = require('node-cron');
const Bookmark = require('../models/Bookmark');
const { fetchUrlMetadata } = require('../services/metadataService');

const initMetadataJob = () => {
  // Run every 10 minutes in the background
  cron.schedule('0 */10 * * * *', async () => {
    console.log('[MetadataJob] Searching for bookmarks missing metadata...');
    try {
      // Find bookmarks that have "Untitled Resource" or empty descriptions
      const bookmarks = await Bookmark.find({
        $or: [
          { title: 'Untitled Resource' },
          { title: '' },
          { description: '' }
        ]
      }).limit(10);

      if (bookmarks.length === 0) {
        return;
      }

      console.log(`[MetadataJob] Resolving metadata for ${bookmarks.length} bookmarks...`);
      for (const bookmark of bookmarks) {
        const metadata = await fetchUrlMetadata(bookmark.url);
        if (metadata) {
          if (!bookmark.title || bookmark.title === 'Untitled Resource') {
            bookmark.title = metadata.title || bookmark.title;
          }
          if (!bookmark.description) {
            bookmark.description = metadata.description || bookmark.description;
          }
          if (!bookmark.favicon) {
            bookmark.favicon = metadata.favicon || bookmark.favicon;
          }
          if (!bookmark.thumbnail) {
            bookmark.thumbnail = metadata.thumbnail || bookmark.thumbnail;
          }
          await bookmark.save();
        }
      }
      console.log('[MetadataJob] Background metadata resolution complete.');
    } catch (err) {
      console.error('[MetadataJob] Background worker failed:', err.message);
    }
  });

  console.log('[Jobs] Background metadata scraper job scheduled every 10 minutes.');
};

module.exports = initMetadataJob;
