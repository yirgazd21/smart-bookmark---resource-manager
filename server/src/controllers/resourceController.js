const PlatformResource = require('../models/PlatformResource');
const Bookmark = require('../models/Bookmark');
const Category = require('../models/Category');
const Tag = require('../models/Tag');
const ActivityLog = require('../models/ActivityLog');
const { normalizeUrl } = require('../utils/urlNormalizer');

// @desc    Get all platform resources (for Explore page)
// @route   GET /api/resources
// @access  Public
const getResources = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 12,
      search,
      category,
      tag,
      featured,
      subcategory,
      pricing,
      sortBy = 'popular'
    } = req.query;

    const query = { published: true, status: 'ACTIVE' };

    if (subcategory) {
      query.subcategory = subcategory;
    }
    if (pricing) {
      query.pricing = pricing;
    }

    // Filter by Category slug or ID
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

    // Filter by Tag slug or name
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

    // Filter by Featured flag
    if (featured !== undefined) {
      query.featured = featured === 'true';
    }

    // Keyword Search
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [
        { title: regex },
        { url: regex },
        { description: regex }
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);

    // Sorting
    let sortOptions = {};
    if (sortBy === 'popular') {
      sortOptions = { saveCount: -1, createdAt: -1 };
    } else if (sortBy === 'newest') {
      sortOptions = { createdAt: -1 };
    } else if (sortBy === 'alphabetical') {
      sortOptions = { title: 1 };
    } else {
      sortOptions = { saveCount: -1 };
    }

    // If no category is requested, we fetch all resources and interleave them to ensure a mixed display of all categories.
    // If a category is requested, we run normal DB-level pagination.
    let finalResources = [];
    let totalCount = 0;

    if (!category) {
      // 1. Fetch all matching resources in sorted order
      const allResources = await PlatformResource.find(query)
        .populate('category', 'name slug icon')
        .populate('tags', 'name slug')
        .sort(sortOptions)
        .lean();

      // 2. Group by category slug or ID
      const groups = {};
      allResources.forEach((res) => {
        const catKey = res.category?.slug || 'other';
        if (!groups[catKey]) {
          groups[catKey] = [];
        }
        groups[catKey].push(res);
      });

      // 3. Interleave resources round-robin
      const interleaved = [];
      const catKeys = Object.keys(groups);
      let hasMore = true;
      let index = 0;

      while (hasMore) {
        hasMore = false;
        catKeys.forEach((key) => {
          if (groups[key] && groups[key].length > index) {
            interleaved.push(groups[key][index]);
            hasMore = true;
          }
        });
        index++;
      }

      totalCount = interleaved.length;
      finalResources = interleaved.slice(skip, skip + Number(limit));
    } else {
      // Normal database-level paginated query for single category filtering
      totalCount = await PlatformResource.countDocuments(query);
      finalResources = await PlatformResource.find(query)
        .populate('category', 'name slug icon')
        .populate('tags', 'name slug')
        .sort(sortOptions)
        .skip(skip)
        .limit(Number(limit))
        .lean();
    }

    res.status(200).json({
      success: true,
      count: totalCount,
      page: Number(page),
      totalPages: Math.ceil(totalCount / Number(limit)),
      data: finalResources
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get platform resource by ID
// @route   GET /api/resources/:id
// @access  Public
const getResourceById = async (req, res, next) => {
  try {
    const resource = await PlatformResource.findOne({
      _id: req.params.id,
      published: true,
      status: 'ACTIVE'
    })
      .populate('category', 'name slug icon')
      .populate('tags', 'name slug')
      .lean();

    if (!resource) {
      const error = new Error('Platform resource not found');
      error.statusCode = 404;
      error.code = 'RESOURCE_NOT_FOUND';
      return next(error);
    }

    res.status(200).json({
      success: true,
      data: resource
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Save a platform resource to user library (My Bookmarks)
// @route   POST /api/resources/:id/save
// @access  Private
const saveResource = async (req, res, next) => {
  try {
    const resource = await PlatformResource.findById(req.params.id);
    if (!resource || resource.status !== 'ACTIVE' || !resource.published) {
      const error = new Error('Platform resource not found or inactive');
      error.statusCode = 404;
      error.code = 'RESOURCE_NOT_FOUND';
      return next(error);
    }

    const normalizedUrl = normalizeUrl(resource.url);

    // Check if user already bookmarked this URL
    const existingBookmark = await Bookmark.findOne({
      userId: req.user._id,
      url: normalizedUrl
    });

    if (existingBookmark) {
      return res.status(200).json({
        success: true,
        message: 'Resource is already in your bookmarks library',
        data: existingBookmark
      });
    }

    // Create the bookmark copy pointing to the platform resource
    const bookmark = await Bookmark.create({
      userId: req.user._id,
      platformResourceId: resource._id,
      url: normalizedUrl,
      title: resource.title,
      description: resource.description,
      category: resource.category,
      subcategory: resource.subcategory || '',
      pricing: resource.pricing || 'unknown',
      tags: resource.tags,
      favicon: resource.logo || '',
      thumbnail: resource.thumbnail || '',
      isFavorite: false,
      isRead: false
    });

    // Increment saveCount on PlatformResource
    resource.saveCount += 1;
    await resource.save();

    // Log user activity
    await ActivityLog.create({
      userId: req.user._id,
      action: 'resource_saved',
      details: { resourceId: resource._id, bookmarkId: bookmark._id, title: resource.title }
    });

    res.status(201).json({
      success: true,
      message: 'Resource saved to your bookmarks library',
      data: bookmark
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getResources,
  getResourceById,
  saveResource
};
