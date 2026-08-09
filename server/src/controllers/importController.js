const cheerio = require('cheerio');
const Bookmark = require('../models/Bookmark');
const Collection = require('../models/Collection');
const Category = require('../models/Category');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');
const { normalizeUrl } = require('../utils/urlNormalizer');

// Parse Netscape HTML Bookmark exports
const parseHtmlBookmarks = (htmlString) => {
  const $ = cheerio.load(htmlString);
  const items = [];

  $('a').each((_, el) => {
    const url = $(el).attr('href');
    const title = $(el).text() || 'Untitled';
    
    // Find closest folder name
    let folder = 'Imported';
    const parentDL = $(el).closest('dl');
    if (parentDL.length > 0) {
      // Find the header (H3) tag that precedes this description list (DL)
      const prevH3 = parentDL.prev('h3');
      if (prevH3.length > 0) {
        folder = prevH3.text().trim();
      }
    }

    if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
      items.push({ url, title, folder });
    }
  });

  return items;
};

// Parse CSV Bookmarks
const parseCsvBookmarks = (csvString) => {
  const items = [];
  const lines = csvString.split(/\r?\n/);
  if (lines.length < 2) return [];

  // Parse headers
  const headers = lines[0].split(',').map((h) => h.trim().replace(/^["']|["']$/g, '').toLowerCase());
  const urlIdx = headers.indexOf('url');
  const titleIdx = headers.indexOf('title');
  const descIdx = headers.indexOf('description');
  const folderIdx = headers.indexOf('folder');

  if (urlIdx === -1) return [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // Simplistic CSV cell parsing (handling quotes)
    const matches = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || line.split(',');
    const cells = matches.map((c) => c.trim().replace(/^["']|["']$/g, ''));

    const url = cells[urlIdx];
    if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
      items.push({
        url,
        title: titleIdx !== -1 ? cells[titleIdx] || 'Untitled' : 'Untitled',
        description: descIdx !== -1 ? cells[descIdx] || '' : '',
        folder: folderIdx !== -1 ? cells[folderIdx] || 'Imported' : 'Imported'
      });
    }
  }

  return items;
};

// @desc    Upload and parse bookmarks for preview
// @route   POST /api/import/preview
// @access  Private
const getImportPreview = async (req, res, next) => {
  try {
    const { fileContent, fileType } = req.body;

    if (!fileContent) {
      const error = new Error('File content is required');
      error.statusCode = 400;
      error.code = 'CONTENT_REQUIRED';
      return next(error);
    }

    let parsedItems = [];

    if (fileType === 'html') {
      parsedItems = parseHtmlBookmarks(fileContent);
    } else if (fileType === 'json') {
      try {
        const json = JSON.parse(fileContent);
        parsedItems = Array.isArray(json) ? json : [json];
      } catch (e) {
        const error = new Error('Invalid JSON format');
        error.statusCode = 400;
        error.code = 'INVALID_JSON';
        return next(error);
      }
    } else if (fileType === 'csv') {
      parsedItems = parseCsvBookmarks(fileContent);
    } else {
      const error = new Error('Unsupported file type. Use html, json, or csv.');
      error.statusCode = 400;
      error.code = 'UNSUPPORTED_TYPE';
      return next(error);
    }

    // Uniqueness & duplicate detection against database
    const previewItems = [];
    const userBookmarks = await Bookmark.find({ userId: req.user._id });
    const userBookmarkUrls = new Set(userBookmarks.map((b) => b.url));

    for (const item of parsedItems) {
      const normalized = normalizeUrl(item.url);
      const isDuplicate = userBookmarkUrls.has(normalized);

      previewItems.push({
        url: item.url,
        normalizedUrl: normalized,
        title: item.title || 'Untitled Resource',
        description: item.description || '',
        folder: item.folder || 'Imported',
        isDuplicate
      });
    }

    res.status(200).json({
      success: true,
      count: previewItems.length,
      data: previewItems
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Confirm and execute bookmark import
// @route   POST /api/import/confirm
// @access  Private
const confirmImport = async (req, res, next) => {
  try {
    const { items } = req.body; // Array of items approved for import

    if (!items || !Array.isArray(items) || items.length === 0) {
      const error = new Error('No items provided for import');
      error.statusCode = 400;
      error.code = 'ITEMS_REQUIRED';
      return next(error);
    }

    const defaultCategory = await Category.findOne({ slug: 'other' });
    const categoryId = defaultCategory ? defaultCategory._id : null;

    let importedCount = 0;
    const foldersMap = {}; // Cache collection IDs

    for (const item of items) {
      try {
        const normalized = normalizeUrl(item.url);

        // Double check duplicate
        const dup = await Bookmark.findOne({ userId: req.user._id, url: normalized });
        if (dup) continue; // Skip duplicates

        const bookmark = await Bookmark.create({
          userId: req.user._id,
          url: normalized,
          title: item.title || 'Untitled Resource',
          description: item.description || '',
          category: categoryId,
          favicon: '',
          thumbnail: ''
        });

        // Manage collections folders mapping
        if (item.folder && item.folder !== 'Imported') {
          let collectionId = foldersMap[item.folder];

          if (!collectionId) {
            // Find or create collection
            const slug = item.folder.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
            let collection = await Collection.findOne({ userId: req.user._id, slug });
            
            if (!collection) {
              collection = await Collection.create({
                userId: req.user._id,
                name: item.folder,
                slug,
                isPublic: false,
                bookmarks: []
              });
            }
            collectionId = collection._id;
            foldersMap[item.folder] = collectionId;
          }

          // Add bookmark to collection
          await Collection.findByIdAndUpdate(collectionId, {
            $addToSet: { bookmarks: bookmark._id }
          });
        }

        importedCount++;
      } catch (err) {
        console.error(`[ImportConfirm] Failed to insert ${item.url}: ${err.message}`);
      }
    }

    // Create Notification
    await Notification.create({
      userId: req.user._id,
      title: 'Import Completed',
      message: `Successfully imported ${importedCount} bookmarks into your library.`,
      type: 'success'
    });

    // Create Activity Log
    await ActivityLog.create({
      userId: req.user._id,
      action: 'bookmarks_imported',
      details: { count: importedCount }
    });

    res.status(200).json({
      success: true,
      message: `Successfully imported ${importedCount} bookmarks`,
      importedCount
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getImportPreview,
  confirmImport
};
