const User = require('../models/User');
const Bookmark = require('../models/Bookmark');
const PlatformResource = require('../models/PlatformResource');
const Category = require('../models/Category');
const Collection = require('../models/Collection');
const ActivityLog = require('../models/ActivityLog');
const Tag = require('../models/Tag');

// Helper to resolve tags
const resolveTags = async (tagNames) => {
  if (!tagNames) return [];
  const namesArray = typeof tagNames === 'string'
    ? tagNames.split(',').map(t => t.trim().replace(/^#/, ''))
    : (Array.isArray(tagNames) ? tagNames : []);

  const tagIds = [];
  for (const name of namesArray) {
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

// Helper to generate slug
const slugify = (text) => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/--+/g, '-');
};

// @desc    Get global platform stats
// @route   GET /api/admin/stats
// @access  Private/Admin
const getDashboardStats = async (req, res, next) => {
  try {
    const totalUsers = await User.countDocuments({ role: 'USER' });
    const totalBookmarks = await Bookmark.countDocuments({});
    const totalResources = await PlatformResource.countDocuments({});
    const totalCollections = await Collection.countDocuments({});
    const publicCollections = await Collection.countDocuments({ isPublic: true });

    // Popular categories (aggregate bookmarks category counts)
    const categoryStats = await Bookmark.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);

    const populatedCategoryStats = await Category.populate(categoryStats, {
      path: '_id',
      select: 'name slug icon'
    });

    // Recent activity logs
    const recentActivity = await ActivityLog.find({})
      .populate('userId', 'username email')
      .sort({ createdAt: -1 })
      .limit(10);

    res.status(200).json({
      success: true,
      data: {
        stats: {
          totalUsers,
          totalBookmarks,
          totalResources,
          totalCollections,
          publicCollections
        },
        popularCategories: populatedCategoryStats.map((item) => ({
          category: item._id,
          count: item.count
        })),
        recentActivity
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all users list
// @route   GET /api/admin/users
// @access  Private/Admin
const getUsers = async (req, res, next) => {
  try {
    const users = await User.find({ role: 'USER' }).select('-password').sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create platform resource
// @route   POST /api/admin/resources
// @access  Private/Admin
const createPlatformResource = async (req, res, next) => {
  try {
    const { title, url, description, category, subcategory, pricing, tags, logo, thumbnail, status, featured } = req.body;

    if (!title || !url || !category) {
      const error = new Error('Please provide title, url, and category');
      error.statusCode = 400;
      error.code = 'FIELDS_REQUIRED';
      return next(error);
    }

    // Resolve Category
    const foundCategory = await Category.findOne({
      $or: [
        { _id: category.match(/^[0-9a-fA-F]{24}$/) ? category : null },
        { slug: category.toLowerCase() }
      ].filter(Boolean)
    });

    if (!foundCategory) {
      const error = new Error('Invalid category specified');
      error.statusCode = 400;
      error.code = 'INVALID_CATEGORY';
      return next(error);
    }

    const resolvedTagIds = await resolveTags(tags);

    const resource = await PlatformResource.create({
      title,
      url,
      description: description || '',
      category: foundCategory._id,
      subcategory: subcategory || '',
      pricing: pricing || 'unknown',
      tags: resolvedTagIds,
      logo: logo || '',
      thumbnail: thumbnail || '',
      status: status || 'ACTIVE',
      featured: featured === true,
      createdBy: req.user._id
    });

    res.status(201).json({
      success: true,
      message: 'Platform resource created successfully',
      data: resource
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update platform resource
// @route   PATCH /api/admin/resources/:id
// @access  Private/Admin
const updatePlatformResource = async (req, res, next) => {
  try {
    const { title, url, description, category, subcategory, pricing, tags, logo, thumbnail, status, featured, published } = req.body;

    const resource = await PlatformResource.findById(req.params.id);
    if (!resource) {
      const error = new Error('Platform resource not found');
      error.statusCode = 404;
      error.code = 'RESOURCE_NOT_FOUND';
      return next(error);
    }

    if (title !== undefined) resource.title = title;
    if (url !== undefined) resource.url = url;
    if (description !== undefined) resource.description = description;
    if (logo !== undefined) resource.logo = logo;
    if (thumbnail !== undefined) resource.thumbnail = thumbnail;
    if (status !== undefined) resource.status = status;
    if (featured !== undefined) resource.featured = featured;
    if (published !== undefined) resource.published = published;
    if (tags !== undefined) {
      const resolvedTagIds = await resolveTags(tags);
      resource.tags = resolvedTagIds;
    }
    if (subcategory !== undefined) resource.subcategory = subcategory;
    if (pricing !== undefined) resource.pricing = pricing;

    if (category !== undefined) {
      const foundCategory = await Category.findOne({
        $or: [
          { _id: category.match(/^[0-9a-fA-F]{24}$/) ? category : null },
          { slug: category.toLowerCase() }
        ].filter(Boolean)
      });
      if (foundCategory) {
        resource.category = foundCategory._id;
      }
    }

    await resource.save();

    res.status(200).json({
      success: true,
      message: 'Platform resource updated successfully',
      data: resource
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete platform resource
// @route   DELETE /api/admin/resources/:id
// @access  Private/Admin
const deletePlatformResource = async (req, res, next) => {
  try {
    const resource = await PlatformResource.findById(req.params.id);
    if (!resource) {
      const error = new Error('Platform resource not found');
      error.statusCode = 404;
      error.code = 'RESOURCE_NOT_FOUND';
      return next(error);
    }

    await PlatformResource.deleteOne({ _id: resource._id });

    res.status(200).json({
      success: true,
      message: 'Platform resource deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create global category
// @route   POST /api/admin/categories
// @access  Private/Admin
const createCategory = async (req, res, next) => {
  try {
    const { name, description, icon, subcategories } = req.body;

    if (!name) {
      const error = new Error('Category name is required');
      error.statusCode = 400;
      error.code = 'NAME_REQUIRED';
      return next(error);
    }

    const slug = slugify(name);
    const slugExists = await Category.findOne({ slug });
    if (slugExists) {
      const error = new Error('Category name or slug already exists');
      error.statusCode = 400;
      error.code = 'CATEGORY_EXISTS';
      return next(error);
    }

    let subList = [];
    if (subcategories) {
      subList = typeof subcategories === 'string'
        ? subcategories.split(',').map(s => s.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''))
        : (Array.isArray(subcategories) ? subcategories : []);
      subList = subList.filter(Boolean);
    }

    const category = await Category.create({
      name,
      slug,
      description: description || '',
      icon: icon || 'Bookmark',
      subcategories: subList
    });

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: category
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update global category
// @route   PATCH /api/admin/categories/:id
// @access  Private/Admin
const updateCategory = async (req, res, next) => {
  try {
    const { name, description, icon, subcategories } = req.body;

    const category = await Category.findById(req.params.id);
    if (!category) {
      const error = new Error('Category not found');
      error.statusCode = 404;
      error.code = 'CATEGORY_NOT_FOUND';
      return next(error);
    }

    if (name !== undefined) {
      category.name = name;
      category.slug = slugify(name);
    }
    if (description !== undefined) category.description = description;
    if (icon !== undefined) category.icon = icon;
    if (subcategories !== undefined) {
      let subList = typeof subcategories === 'string'
        ? subcategories.split(',').map(s => s.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''))
        : (Array.isArray(subcategories) ? subcategories : []);
      category.subcategories = subList.filter(Boolean);
    }

    await category.save();

    res.status(200).json({
      success: true,
      message: 'Category updated successfully',
      data: category
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete global category
// @route   DELETE /api/admin/categories/:id
// @access  Private/Admin
const deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      const error = new Error('Category not found');
      error.statusCode = 404;
      error.code = 'CATEGORY_NOT_FOUND';
      return next(error);
    }

    if (category.slug === 'other') {
      const error = new Error('Cannot delete default "Other" category');
      error.statusCode = 400;
      error.code = 'PROTECTED_CATEGORY';
      return next(error);
    }

    await Category.deleteOne({ _id: category._id });

    // Map bookmarks in this deleted category back to "Other"
    const otherCategory = await Category.findOne({ slug: 'other' });
    if (otherCategory) {
      await Bookmark.updateMany({ category: category._id }, { category: otherCategory._id });
      await PlatformResource.updateMany({ category: category._id }, { category: otherCategory._id });
    }

    res.status(200).json({
      success: true,
      message: 'Category deleted and bookmarks migrated successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats,
  getUsers,
  createPlatformResource,
  updatePlatformResource,
  deletePlatformResource,
  createCategory,
  updateCategory,
  deleteCategory
};
