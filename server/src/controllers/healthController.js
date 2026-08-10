const Bookmark = require('../models/Bookmark');

// @desc    Get all broken bookmarks for the logged in user
// @route   GET /api/health/broken
// @access  Private
const getBrokenBookmarks = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const brokenBookmarks = await Bookmark.find({ userId, healthStatus: 'broken' })
      .populate('category', 'name slug icon')
      .populate('tags', 'name slug');

    res.status(200).json({
      success: true,
      count: brokenBookmarks.length,
      data: brokenBookmarks
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Batch delete all broken bookmarks for the logged in user
// @route   DELETE /api/health/broken
// @access  Private
const deleteBrokenBookmarks = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const result = await Bookmark.deleteMany({ userId, healthStatus: 'broken' });

    res.status(200).json({
      success: true,
      message: `Successfully deleted ${result.deletedCount} broken bookmarks`,
      data: result
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getBrokenBookmarks,
  deleteBrokenBookmarks
};
