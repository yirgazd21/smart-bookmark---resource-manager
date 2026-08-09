const Bookmark = require('../models/Bookmark');
const Collection = require('../models/Collection');
const PlatformResource = require('../models/PlatformResource');
const Category = require('../models/Category');
const ActivityLog = require('../models/ActivityLog');

// @desc    Get user dashboard aggregated stats
// @route   GET /api/dashboard/stats
// @access  Private
const getDashboardStats = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // 1. Basic counts
    const totalBookmarks = await Bookmark.countDocuments({ userId });
    const totalFavorites = await Bookmark.countDocuments({ userId, isFavorite: true });
    const totalCollections = await Collection.countDocuments({ userId });
    const totalUnread = await Bookmark.countDocuments({ userId, isRead: false });

    // 2. Recent bookmarks (last 5)
    const recentlyAdded = await Bookmark.find({ userId })
      .populate('category', 'name slug icon')
      .populate('tags', 'name slug')
      .sort({ createdAt: -1 })
      .limit(5);

    // 3. Recently visited bookmarks (last 5)
    const recentlyVisited = await Bookmark.find({ userId, lastVisitedAt: { $ne: null } })
      .populate('category', 'name slug icon')
      .sort({ lastVisitedAt: -1 })
      .limit(5);

    // 4. Most visited bookmarks (last 5)
    const mostVisited = await Bookmark.find({ userId, visitCount: { $gt: 0 } })
      .populate('category', 'name slug icon')
      .sort({ visitCount: -1 })
      .limit(5);

    // 5. Popular platform resources (top 5)
    const popularResources = await PlatformResource.find({ published: true, status: 'ACTIVE' })
      .populate('category', 'name slug icon')
      .sort({ saveCount: -1 })
      .limit(5);

    // 6. Suggested resources (not bookmarked by this user)
    const userBookmarkedUrls = await Bookmark.find({ userId }).distinct('url');
    const suggestedResources = await PlatformResource.find({
      published: true,
      status: 'ACTIVE',
      url: { $nin: userBookmarkedUrls }
    })
      .populate('category', 'name slug icon')
      .limit(5);

    // 7. Categories overview (count of user bookmarks in each category)
    const categoryCounts = await Bookmark.aggregate([
      { $match: { userId } },
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);
    const populatedCategoryCounts = await Category.populate(categoryCounts, {
      path: '_id',
      select: 'name slug icon'
    });

    // 8. Recent user activities
    const recentActivities = await ActivityLog.find({ userId })
      .sort({ createdAt: -1 })
      .limit(5);

    res.status(200).json({
      success: true,
      data: {
        counts: {
          totalBookmarks,
          totalFavorites,
          totalCollections,
          totalUnread
        },
        recentlyAdded,
        recentlyVisited,
        mostVisited,
        popularResources,
        suggestedResources,
        categoriesOverview: populatedCategoryCounts.map((item) => ({
          category: item._id,
          count: item.count
        })),
        recentActivities
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats
};
