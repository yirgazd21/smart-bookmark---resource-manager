const Bookmark = require('../models/Bookmark');
const PlatformResource = require('../models/PlatformResource');
const Category = require('../models/Category');
const Tag = require('../models/Tag');
const ActivityLog = require('../models/ActivityLog');
const { fetchUrlMetadata } = require('../services/metadataService');
const { normalizeUrl } = require('../utils/urlNormalizer');

// Helper to resolve tag names to ObjectIds
const resolveTags = async (tagNames) => {
  if (!tagNames || !Array.isArray(tagNames)) return [];
  const tagIds = [];
  for (const name of tagNames) {
    if (!name || typeof name !== 'string') continue;
    const cleanName = name.trim();
    const slug = cleanName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    if (!slug) continue;
    
    let tag = await Tag.findOne({ slug });
    if (!tag) {
      tag = await Tag.create({ name: cleanName, slug });
    }
    tagIds.push(tag._id);
  }
  return tagIds;
};

// @desc    Get all user bookmarks (with filtering, sorting, pagination)
// @route   GET /api/bookmarks
// @access  Private
const getBookmarks = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const {
      page = 1,
      limit = 12,
      search,
      category,
      tag,
      isFavorite,
      isRead,
      subcategory,
      pricing,
      sortBy = 'newest'
    } = req.query;

    const query = { userId };

    if (subcategory) {
      query.subcategory = subcategory;
    }
    if (pricing) {
      query.pricing = pricing;
    }

    // Filtering by category
    if (category) {
      // Could be category ID or slug
      const foundCategory = await Category.findOne({
        $or: [
          { _id: category.match(/^[0-9a-fA-F]{24}$/) ? category : null },
          { slug: category }
        ].filter(Boolean)
      });
      if (foundCategory) {
        query.category = foundCategory._id;
      } else {
        // Return empty results if category not found
        return res.status(200).json({
          success: true,
          count: 0,
          page: Number(page),
          totalPages: 0,
          data: []
        });
      }
    }

    // Filtering by tag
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

    // Filtering by Favorite
    if (isFavorite !== undefined) {
      query.isFavorite = isFavorite === 'true';
    }

    // Filtering by Read Status
    if (isRead !== undefined) {
      query.isRead = isRead === 'true';
    }

    // Full-text search
    if (search) {
      query.$text = { $search: search };
    }

    // Pagination
    const skip = (Number(page) - 1) * Number(limit);

    // Sorting
    let sortOptions = {};
    if (sortBy === 'newest') {
      sortOptions = { createdAt: -1 };
    } else if (sortBy === 'oldest') {
      sortOptions = { createdAt: 1 };
    } else if (sortBy === 'alphabetical') {
      sortOptions = { title: 1 };
    } else if (sortBy === 'recently-updated') {
      sortOptions = { updatedAt: -1 };
    } else if (sortBy === 'most-visited') {
      sortOptions = { visitCount: -1 };
    } else if (sortBy === 'favorites') {
      sortOptions = { isFavorite: -1, createdAt: -1 };
    } else {
      sortOptions = { createdAt: -1 };
    }

    const total = await Bookmark.countDocuments(query);
    
    // Execute query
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

// @desc    Get single bookmark details
// @route   GET /api/bookmarks/:id
// @access  Private
const getBookmarkById = async (req, res, next) => {
  try {
    const bookmark = await Bookmark.findOne({
      _id: req.params.id,
      userId: req.user._id
    })
      .populate('category', 'name slug icon')
      .populate('tags', 'name slug');

    if (!bookmark) {
      const error = new Error('Bookmark not found or access denied');
      error.statusCode = 404;
      error.code = 'BOOKMARK_NOT_FOUND';
      return next(error);
    }

    res.status(200).json({
      success: true,
      data: bookmark
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new bookmark
// @route   POST /api/bookmarks
// @access  Private
const createBookmark = async (req, res, next) => {
  try {
    const {
      url,
      title,
      description,
      summary,
      category, // category ID or Category Name/slug
      subcategory,
      pricing,
      tags, // array of strings
      notes,
      isFavorite,
      isRead
    } = req.body;

    if (!url) {
      const error = new Error('Please provide a URL');
      error.statusCode = 400;
      error.code = 'URL_REQUIRED';
      return next(error);
    }

    const normalizedUrl = normalizeUrl(url);

    // Duplicate detection
    const existingBookmark = await Bookmark.findOne({
      userId: req.user._id,
      url: normalizedUrl
    });

    if (existingBookmark) {
      return res.status(409).json({
        success: false,
        message: 'Bookmark already exists for this URL.',
        code: 'DUPLICATE_BOOKMARK',
        data: {
          bookmarkId: existingBookmark._id
        }
      });
    }

    // Resolve Category
    let categoryId;
    if (category) {
      const foundCategory = await Category.findOne({
        $or: [
          { _id: category.match(/^[0-9a-fA-F]{24}$/) ? category : null },
          { slug: category.toLowerCase() },
          { name: new RegExp(`^${category}$`, 'i') }
        ].filter(Boolean)
      });
      if (foundCategory) {
        categoryId = foundCategory._id;
      }
    }

    // Fallback category if none was matched
    if (!categoryId) {
      const otherCategory = await Category.findOne({ slug: 'other' });
      categoryId = otherCategory ? otherCategory._id : null;
    }

    // Fetch meta details if not completely provided
    let metadata = {};
    if (!title) {
      metadata = (await fetchUrlMetadata(url)) || {};
    }

    // Resolve Tags
    const resolvedTagIds = await resolveTags(tags);

    // Check if there is a matching platform resource to auto-resolve subcategory & pricing
    const platformResource = await PlatformResource.findOne({ url: normalizedUrl });
    const resolvedSubcategory = subcategory || (platformResource ? platformResource.subcategory : '');
    const resolvedPricing = pricing || (platformResource ? platformResource.pricing : 'unknown');
    const resolvedSummary = summary || (platformResource ? platformResource.summary : '');

    // Create bookmark record
    const bookmark = await Bookmark.create({
      userId: req.user._id,
      url: normalizedUrl,
      title: title || metadata.title || 'Untitled Resource',
      description: description || metadata.description || '',
      summary: resolvedSummary,
      category: categoryId,
      subcategory: resolvedSubcategory,
      pricing: resolvedPricing,
      platformResourceId: platformResource ? platformResource._id : null,
      tags: resolvedTagIds,
      notes: notes || '',
      favicon: metadata.favicon || '',
      thumbnail: metadata.thumbnail || '',
      isFavorite: isFavorite === true,
      isRead: isRead === true
    });

    // Populate category and tags for response
    const populated = await Bookmark.findById(bookmark._id)
      .populate('category', 'name slug icon')
      .populate('tags', 'name slug');

    // Create Activity Log
    await ActivityLog.create({
      userId: req.user._id,
      action: 'bookmark_created',
      details: { bookmarkId: bookmark._id, url: normalizedUrl }
    });

    res.status(201).json({
      success: true,
      message: 'Bookmark created successfully',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a bookmark
// @route   PATCH /api/bookmarks/:id
// @access  Private
const updateBookmark = async (req, res, next) => {
  try {
    const {
      title,
      description,
      summary,
      category,
      tags,
      notes,
      isFavorite,
      isRead,
      visitCount,
      lastVisitedAt
    } = req.body;

    const bookmark = await Bookmark.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!bookmark) {
      const error = new Error('Bookmark not found or access denied');
      error.statusCode = 404;
      error.code = 'BOOKMARK_NOT_FOUND';
      return next(error);
    }

    // Update fields
    if (title !== undefined) bookmark.title = title;
    if (description !== undefined) bookmark.description = description;
    if (summary !== undefined) bookmark.summary = summary;
    if (notes !== undefined) bookmark.notes = notes;
    if (isFavorite !== undefined) bookmark.isFavorite = isFavorite;
    if (isRead !== undefined) bookmark.isRead = isRead;
    if (visitCount !== undefined) bookmark.visitCount = visitCount;
    if (lastVisitedAt !== undefined) bookmark.lastVisitedAt = lastVisitedAt;

    // Resolve Category if updated
    if (category !== undefined) {
      const foundCategory = await Category.findOne({
        $or: [
          { _id: category.match(/^[0-9a-fA-F]{24}$/) ? category : null },
          { slug: category.toLowerCase() }
        ].filter(Boolean)
      });
      if (foundCategory) {
        bookmark.category = foundCategory._id;
      }
    }

    // Resolve Tags if updated
    if (tags !== undefined) {
      const resolvedTagIds = await resolveTags(tags);
      bookmark.tags = resolvedTagIds;
    }

    await bookmark.save();

    const populated = await Bookmark.findById(bookmark._id)
      .populate('category', 'name slug icon')
      .populate('tags', 'name slug');

    res.status(200).json({
      success: true,
      message: 'Bookmark updated successfully',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a bookmark
// @route   DELETE /api/bookmarks/:id
// @access  Private
const deleteBookmark = async (req, res, next) => {
  try {
    const bookmark = await Bookmark.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!bookmark) {
      const error = new Error('Bookmark not found or access denied');
      error.statusCode = 404;
      error.code = 'BOOKMARK_NOT_FOUND';
      return next(error);
    }

    await Bookmark.deleteOne({ _id: bookmark._id });

    // Log Activity
    await ActivityLog.create({
      userId: req.user._id,
      action: 'bookmark_deleted',
      details: { bookmarkId: bookmark._id, title: bookmark.title }
    });

    res.status(200).json({
      success: true,
      message: 'Bookmark deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Suggest metadata, category, tags, and summary using AI
// @route   POST /api/bookmarks/ai-suggest
// @access  Private
const getAiSuggestions = async (req, res, next) => {
  try {
    const { url } = req.body;
    if (!url) {
      const error = new Error('URL is required');
      error.statusCode = 400;
      error.code = 'URL_REQUIRED';
      return next(error);
    }

    const normalized = normalizeUrl(url);

    // Check duplicate first
    const dup = await Bookmark.findOne({ userId: req.user._id, url: normalized });
    const duplicateData = dup ? { isDuplicate: true, bookmarkId: dup._id } : { isDuplicate: false };

    // Fetch meta details safely
    const metadata = await fetchUrlMetadata(url);
    if (!metadata) {
      return res.status(200).json({
        success: true,
        data: {
          title: '',
          description: '',
          favicon: '',
          thumbnail: '',
          category: 'other',
          tags: ['web'],
          summary: 'Could not resolve metadata.',
          ...duplicateData
        }
      });
    }

    const { suggestCategory, suggestTags, generateSummary } = require('../services/aiService');
    
    // Concurrently trigger AI tasks for speed
    const [categorySlug, tags, summary] = await Promise.all([
      suggestCategory(metadata.title, metadata.description),
      suggestTags(metadata.title, metadata.description),
      generateSummary(metadata.title, metadata.description)
    ]);

    res.status(200).json({
      success: true,
      data: {
        title: metadata.title,
        description: metadata.description,
        favicon: metadata.favicon,
        thumbnail: metadata.thumbnail,
        category: categorySlug,
        tags,
        summary,
        ...duplicateData
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getBookmarks,
  getBookmarkById,
  createBookmark,
  updateBookmark,
  deleteBookmark,
  getAiSuggestions
};
