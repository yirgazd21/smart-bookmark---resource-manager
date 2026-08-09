const Bookmark = require('../models/Bookmark');
const Collection = require('../models/Collection');

// Serialize bookmarks into Netscape HTML format
const exportToHtml = (bookmarks, collections) => {
  let html = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<!-- This is an automatically generated file.
     It will be read and written.
     DO NOT EDIT! -->
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE>
<H1>Bookmarks</H1>
<DL><p>
`;

  // Track bookmarks exported within collections to avoid exporting them in the root
  const exportedInCollections = new Set();

  // 1. Export Collections as Folders
  for (const col of collections) {
    if (col.bookmarks && col.bookmarks.length > 0) {
      html += `    <DT><H3 ADD_DATE="${Math.floor(col.createdAt / 1000)}" LAST_MODIFIED="${Math.floor(col.updatedAt / 1000)}">${col.name}</H3>\n`;
      html += `    <DL><p>\n`;
      
      for (const bookmark of col.bookmarks) {
        html += `        <DT><A HREF="${bookmark.url}" ADD_DATE="${Math.floor(bookmark.createdAt / 1000)}">${bookmark.title}</A>\n`;
        if (bookmark.description) {
          html += `        <DD>${bookmark.description}\n`;
        }
        exportedInCollections.add(bookmark._id.toString());
      }
      
      html += `    </DL><p>\n`;
    }
  }

  // 2. Export remaining root Bookmarks
  html += `    <DT><H3>Imported</H3>\n`;
  html += `    <DL><p>\n`;
  for (const b of bookmarks) {
    if (!exportedInCollections.has(b._id.toString())) {
      html += `        <DT><A HREF="${b.url}" ADD_DATE="${Math.floor(b.createdAt / 1000)}">${b.title}</A>\n`;
      if (b.description) {
        html += `        <DD>${b.description}\n`;
      }
    }
  }
  html += `    </DL><p>\n`;

  html += `</DL><p>\n`;
  return html;
};

// Serialize bookmarks to CSV
const exportToCsv = (bookmarks) => {
  const headers = ['title', 'url', 'description', 'notes', 'isFavorite', 'isRead', 'visitCount', 'createdAt'];
  let csv = headers.join(',') + '\n';

  for (const b of bookmarks) {
    const row = [
      `"${(b.title || '').replace(/"/g, '""')}"`,
      `"${(b.url || '').replace(/"/g, '""')}"`,
      `"${(b.description || '').replace(/"/g, '""')}"`,
      `"${(b.notes || '').replace(/"/g, '""')}"`,
      b.isFavorite ? 'true' : 'false',
      b.isRead ? 'true' : 'false',
      b.visitCount || 0,
      b.createdAt ? b.createdAt.toISOString() : ''
    ];
    csv += row.join(',') + '\n';
  }

  return csv;
};

// @desc    Export bookmarks
// @route   GET /api/export
// @access  Private
const exportBookmarks = async (req, res, next) => {
  try {
    const format = (req.query.format || 'json').toLowerCase();
    
    // Fetch all user bookmarks
    const bookmarks = await Bookmark.find({ userId: req.user._id })
      .populate('category', 'name slug')
      .populate('tags', 'name slug');

    // Fetch user collections
    const collections = await Collection.find({ userId: req.user._id })
      .populate('bookmarks');

    if (format === 'html') {
      const htmlContent = exportToHtml(bookmarks, collections);
      res.setHeader('Content-Type', 'text/html');
      res.setHeader('Content-Disposition', 'attachment; filename="smart_bookmarks.html"');
      return res.status(200).send(htmlContent);
    } 
    
    if (format === 'csv') {
      const csvContent = exportToCsv(bookmarks);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="smart_bookmarks.csv"');
      return res.status(200).send(csvContent);
    }

    // Default to JSON export
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="smart_bookmarks.json"');
    return res.status(200).json(bookmarks);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  exportBookmarks
};
