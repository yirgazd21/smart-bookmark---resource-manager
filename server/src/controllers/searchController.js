const Bookmark = require('../models/Bookmark');
const Category = require('../models/Category');
const Tag = require('../models/Tag');

// @desc    Unified search across bookmarks
// @route   GET /api/search
// @access  Private
const searchBookmarks = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const {
      q = '',
      category,
      tag,
      isFavorite,
      isRead,
      subcategory,
      pricing,
      sortBy = 'newest',
      page = 1,
      limit = 12
    } = req.query;

    const query = { userId };

    if (subcategory) {
      query.subcategory = subcategory;
    }
    if (pricing) {
      query.pricing = pricing;
    }

    // 1. Keyword search (supports partial regex match on multiple fields)
    if (q.trim()) {
      const regex = new RegExp(q.trim(), 'i');
      query.$or = [
        { title: regex },
        { url: regex },
        { description: regex },
        { notes: regex }
      ];
    }

    // 2. Filter by Category slug/id
    if (category) {
      const foundCategory = await Category.findOne({
        $or: [
          { _id: category.match(/^[0-9a-fA-F]{24}$/) ? category : null },
          { slug: category }
        ].filter(Boolean)
      });
      if (foundCategory) {
        query.category = foundCategory._id;
      } else {
        return res.status(200).json({
          success: true,
          count: 0,
          page: Number(page),
          totalPages: 0,
          data: []
        });
      }
    }

    // 3. Filter by Tag slug/name
    if (tag) {
      const foundTag = await Tag.findOne({
        $or: [
          { _id: tag.match(/^[0-9a-fA-F]{24}$/) ? tag : null },
          { slug: tag.toLowerCase() },
          { name: new RegExp(`^${tag}$`, 'i') }
        ].filter(Boolean)
      });
      if (foundTag) {
        query.tags = foundTag._id;
      } else {
        return res.status(200).json({
          success: true,
          count: 0,
          page: Number(page),
          totalPages: 0,
          data: []
        });
      }
    }

    // 4. Filter by Favorite
    if (isFavorite !== undefined) {
      query.isFavorite = isFavorite === 'true';
    }

    // 5. Filter by Read/Unread
    if (isRead !== undefined) {
      query.isRead = isRead === 'true';
    }

    // Pagination
    const skip = (Number(page) - 1) * Number(limit);

    // Sorting options
    let sortOptions = {};
    if (sortBy === 'newest') {
      sortOptions = { createdAt: -1 };
    } else if (sortBy === 'oldest') {
      sortOptions = { createdAt: 1 };
    } else if (sortBy === 'alphabetical') {
      sortOptions = { title: 1 };
    } else if (sortBy === 'most-visited') {
      sortOptions = { visitCount: -1 };
    } else {
      sortOptions = { createdAt: -1 };
    }

    const total = await Bookmark.countDocuments(query);
    const bookmarks = await Bookmark.find(query)
      .populate('category', 'name slug icon')
      .populate('tags', 'name slug')
      .sort(sortOptions)
      .skip(skip)
      .limit(Number(limit));

    res.status(200).json({
      success: true,
      count: total,
      page: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
      data: bookmarks
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Chat with AI about bookmarks library
// @route   POST /api/search/ai-chat
// @access  Private
const aiChatBookmarks = async (req, res, next) => {
  try {
    const { prompt } = req.body;
    if (!prompt) {
      const error = new Error('Please provide a prompt message');
      error.statusCode = 400;
      error.code = 'PROMPT_REQUIRED';
      return next(error);
    }

    const userId = req.user._id;

    // Fetch all user bookmarks populated with category and tags
    const bookmarks = await Bookmark.find({ userId })
      .populate('category', 'name slug')
      .populate('tags', 'name slug');

    const { chatWithBookmarks } = require('../services/aiService');
    const response = await chatWithBookmarks(prompt, bookmarks);

    res.status(200).json({
      success: true,
      data: response
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  searchBookmarks,
  aiChatBookmarks
};
