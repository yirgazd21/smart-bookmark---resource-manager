const Collection = require('../models/Collection');
const Bookmark = require('../models/Bookmark');
const User = require('../models/User');

// Helper to generate clean slugs
const slugify = (text) => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-') // Replace spaces with -
    .replace(/[^a-z0-9-]/g, '') // Remove all non-word chars
    .replace(/--+/g, '-'); // Replace multiple - with single -
};

// @desc    Get all user collections (owned by the user or where they are a collaborator)
// @route   GET /api/collections
// @access  Private
const getCollections = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const collections = await Collection.find({
      $or: [
        { userId: userId },
        { collaborators: userId }
      ]
    })
      .populate('userId', 'username email')
      .populate('collaborators', 'username email')
      .populate({
        path: 'bookmarks',
        populate: [
          { path: 'category', select: 'name slug icon' },
          { path: 'tags', select: 'name slug' }
        ]
      })
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: collections.length,
      data: collections
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single collection details
// @route   GET /api/collections/:id
// @access  Private
const getCollectionById = async (req, res, next) => {
  try {
    const collection = await Collection.findOne({
      _id: req.params.id,
      $or: [
        { userId: req.user._id },
        { collaborators: req.user._id }
      ]
    })
      .populate('userId', 'username email')
      .populate('collaborators', 'username email')
      .populate({
        path: 'bookmarks',
        populate: [
          { path: 'category', select: 'name slug icon' },
          { path: 'tags', select: 'name slug' }
        ]
      });

    if (!collection) {
      const error = new Error('Collection not found or access denied');
      error.statusCode = 404;
      error.code = 'COLLECTION_NOT_FOUND';
      return next(error);
    }

    res.status(200).json({
      success: true,
      data: collection
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a collection
// @route   POST /api/collections
// @access  Private
const createCollection = async (req, res, next) => {
  try {
    const { name, description, isPublic, bookmarks } = req.body;

    if (!name) {
      const error = new Error('Please provide a collection name');
      error.statusCode = 400;
      error.code = 'NAME_REQUIRED';
      return next(error);
    }

    let slug = slugify(name);
    
    // Check if slug is unique for this user, if not append counter
    let slugExists = await Collection.findOne({ userId: req.user._id, slug });
    let counter = 1;
    while (slugExists) {
      slug = `${slugify(name)}-${counter}`;
      slugExists = await Collection.findOne({ userId: req.user._id, slug });
      counter++;
    }

    // Verify all bookmark IDs belong to this user if provided
    let verifiedBookmarkIds = [];
    if (bookmarks && Array.isArray(bookmarks)) {
      const userBookmarks = await Bookmark.find({
        _id: { $in: bookmarks },
        userId: req.user._id
      });
      verifiedBookmarkIds = userBookmarks.map((b) => b._id);
    }

    const collection = await Collection.create({
      userId: req.user._id,
      name,
      slug,
      description: description || '',
      isPublic: isPublic === true,
      bookmarks: verifiedBookmarkIds,
      collaborators: []
    });

    res.status(201).json({
      success: true,
      message: 'Collection created successfully',
      data: collection
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a collection (Owner or Collaborator can modify)
// @route   PATCH /api/collections/:id
// @access  Private
const updateCollection = async (req, res, next) => {
  try {
    const { name, description, isPublic, bookmarks } = req.body;

    const collection = await Collection.findOne({
      _id: req.params.id,
      $or: [
        { userId: req.user._id },
        { collaborators: req.user._id }
      ]
    });

    if (!collection) {
      const error = new Error('Collection not found or access denied');
      error.statusCode = 404;
      error.code = 'COLLECTION_NOT_FOUND';
      return next(error);
    }

    if (name) {
      collection.name = name;
      // Re-generate slug if name changed (relative to the collection creator's namespace)
      let slug = slugify(name);
      let slugExists = await Collection.findOne({
        userId: collection.userId,
        slug,
        _id: { $ne: collection._id }
      });
      let counter = 1;
      while (slugExists) {
        slug = `${slugify(name)}-${counter}`;
        slugExists = await Collection.findOne({
          userId: collection.userId,
          slug,
          _id: { $ne: collection._id }
        });
        counter++;
      }
      collection.slug = slug;
    }

    if (description !== undefined) collection.description = description;
    if (isPublic !== undefined) collection.isPublic = isPublic;

    // Sync bookmarks if provided (adds current user's bookmarks)
    if (bookmarks && Array.isArray(bookmarks)) {
      const userBookmarks = await Bookmark.find({
        _id: { $in: bookmarks },
        userId: req.user._id
      });
      collection.bookmarks = userBookmarks.map((b) => b._id);
    }

    await collection.save();

    res.status(200).json({
      success: true,
      message: 'Collection updated successfully',
      data: collection
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a collection (Owner ONLY)
// @route   DELETE /api/collections/:id
// @access  Private
const deleteCollection = async (req, res, next) => {
  try {
    const collection = await Collection.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!collection) {
      const error = new Error('Collection not found or access denied');
      error.statusCode = 404;
      error.code = 'COLLECTION_NOT_FOUND';
      return next(error);
    }

    await Collection.deleteOne({ _id: collection._id });

    res.status(200).json({
      success: true,
      message: 'Collection deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add bookmark to collection
// @route   POST /api/collections/:id/bookmarks
// @access  Private
const addBookmark = async (req, res, next) => {
  try {
    const { bookmarkId } = req.body;

    const collection = await Collection.findOne({
      _id: req.params.id,
      $or: [
        { userId: req.user._id },
        { collaborators: req.user._id }
      ]
    });

    if (!collection) {
      const error = new Error('Collection not found or access denied');
      error.statusCode = 404;
      error.code = 'COLLECTION_NOT_FOUND';
      return next(error);
    }

    // Verify bookmark exists and belongs to the user performing the action
    const bookmark = await Bookmark.findOne({
      _id: bookmarkId,
      userId: req.user._id
    });

    if (!bookmark) {
      const error = new Error('Bookmark not found or access denied');
      error.statusCode = 404;
      error.code = 'BOOKMARK_NOT_FOUND';
      return next(error);
    }

    // Add if not already present
    if (!collection.bookmarks.includes(bookmark._id)) {
      collection.bookmarks.push(bookmark._id);
      await collection.save();
    }

    res.status(200).json({
      success: true,
      message: 'Bookmark added to collection successfully',
      data: collection
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove bookmark from collection
// @route   DELETE /api/collections/:id/bookmarks/:bookmarkId
// @access  Private
const removeBookmark = async (req, res, next) => {
  try {
    const { id, bookmarkId } = req.params;

    const collection = await Collection.findOne({
      _id: id,
      $or: [
        { userId: req.user._id },
        { collaborators: req.user._id }
      ]
    });

    if (!collection) {
      const error = new Error('Collection not found or access denied');
      error.statusCode = 404;
      error.code = 'COLLECTION_NOT_FOUND';
      return next(error);
    }

    collection.bookmarks = collection.bookmarks.filter(
      (bId) => bId.toString() !== bookmarkId
    );

    await collection.save();

    res.status(200).json({
      success: true,
      message: 'Bookmark removed from collection successfully',
      data: collection
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add collaborator to collection (Owner ONLY)
// @route   POST /api/collections/:id/collaborators
// @access  Private
const addCollaborator = async (req, res, next) => {
  try {
    const { emailOrUsername } = req.body;
    if (!emailOrUsername) {
      const error = new Error('Please provide email or username');
      error.statusCode = 400;
      error.code = 'EMAIL_OR_USERNAME_REQUIRED';
      return next(error);
    }

    // Find the collection, verify owner
    const collection = await Collection.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!collection) {
      const error = new Error('Collection not found or access denied');
      error.statusCode = 404;
      error.code = 'COLLECTION_NOT_FOUND';
      return next(error);
    }

    // Find the target user to invite
    const targetUser = await User.findOne({
      $or: [
        { email: emailOrUsername.toLowerCase().trim() },
        { username: emailOrUsername.trim() }
      ]
    });

    if (!targetUser) {
      const error = new Error('User not found');
      error.statusCode = 404;
      error.code = 'USER_NOT_FOUND';
      return next(error);
    }

    // Check if user is already owner
    if (targetUser._id.toString() === collection.userId.toString()) {
      const error = new Error('You cannot add yourself as a collaborator');
      error.statusCode = 400;
      error.code = 'CANNOT_ADD_SELF';
      return next(error);
    }

    // Check if already collaborator
    if (collection.collaborators.includes(targetUser._id)) {
      const error = new Error('User is already a collaborator');
      error.statusCode = 400;
      error.code = 'ALREADY_COLLABORATOR';
      return next(error);
    }

    // Add collaborator
    collection.collaborators.push(targetUser._id);
    await collection.save();

    // Return populated details
    const updated = await Collection.findById(collection._id)
      .populate('userId', 'username email')
      .populate('collaborators', 'username email')
      .populate({
        path: 'bookmarks',
        populate: [
          { path: 'category', select: 'name slug icon' },
          { path: 'tags', select: 'name slug' }
        ]
      });

    res.status(200).json({
      success: true,
      message: 'Collaborator added successfully',
      data: updated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove collaborator from collection (Owner ONLY)
// @route   DELETE /api/collections/:id/collaborators/:userId
// @access  Private
const removeCollaborator = async (req, res, next) => {
  try {
    const { id, userId } = req.params;

    // Find collection, verify owner
    const collection = await Collection.findOne({
      _id: id,
      userId: req.user._id
    });

    if (!collection) {
      const error = new Error('Collection not found or access denied');
      error.statusCode = 404;
      error.code = 'COLLECTION_NOT_FOUND';
      return next(error);
    }

    // Pull collaborator
    collection.collaborators = collection.collaborators.filter(
      (cId) => cId.toString() !== userId
    );
    await collection.save();

    // Return populated details
    const updated = await Collection.findById(collection._id)
      .populate('userId', 'username email')
      .populate('collaborators', 'username email')
      .populate({
        path: 'bookmarks',
        populate: [
          { path: 'category', select: 'name slug icon' },
          { path: 'tags', select: 'name slug' }
        ]
      });

    res.status(200).json({
      success: true,
      message: 'Collaborator removed successfully',
      data: updated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get shared public collection by slug or ID
// @route   GET /api/collections/shared/:identifier
// @access  Public
const getSharedCollection = async (req, res, next) => {
  try {
    const { identifier } = req.params;

    // Search by ID or Slug
    const collection = await Collection.findOne({
      $or: [
        { _id: identifier.match(/^[0-9a-fA-F]{24}$/) ? identifier : null },
        { slug: identifier }
      ].filter(Boolean),
      isPublic: true
    })
      .populate({
        path: 'bookmarks',
        select: 'title url description favicon category tags',
        populate: [
          { path: 'category', select: 'name slug icon' },
          { path: 'tags', select: 'name slug' }
        ]
      })
      .populate('userId', 'username'); // Only expose username of creator

    if (!collection) {
      const error = new Error('Shared collection not found or is private');
      error.statusCode = 404;
      error.code = 'COLLECTION_NOT_FOUND';
      return next(error);
    }

    res.status(200).json({
      success: true,
      data: {
        name: collection.name,
        description: collection.description,
        creator: collection.userId.username,
        bookmarks: collection.bookmarks,
        createdAt: collection.createdAt
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCollections,
  getCollectionById,
  createCollection,
  updateCollection,
  deleteCollection,
  addBookmark,
  removeBookmark,
  addCollaborator,
  removeCollaborator,
  getSharedCollection
};
