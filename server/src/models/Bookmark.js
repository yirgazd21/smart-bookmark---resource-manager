const mongoose = require('mongoose');

const bookmarkSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    platformResourceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PlatformResource',
      default: null
    },
    url: {
      type: String,
      required: [true, 'Please provide a URL'],
      trim: true
    },
    title: {
      type: String,
      required: [true, 'Please provide a title'],
      trim: true,
      index: true
    },
    description: {
      type: String,
      default: ''
    },
    summary: {
      type: String,
      default: ''
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Please specify a category'],
      index: true
    },
    subcategory: {
      type: String,
      default: ''
    },
    pricing: {
      type: String,
      enum: ['free', 'paid', 'freemium', 'unknown'],
      default: 'unknown'
    },
    tags: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tag'
      }
    ],
    notes: {
      type: String,
      default: ''
    },
    favicon: {
      type: String,
      default: ''
    },
    thumbnail: {
      type: String,
      default: ''
    },
    isFavorite: {
      type: Boolean,
      default: false,
      index: true
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true
    },
    visitCount: {
      type: Number,
      default: 0
    },
    lastVisitedAt: {
      type: Date,
      default: null
    },
    healthStatus: {
      type: String,
      enum: ['working', 'redirected', 'broken', 'unknown'],
      default: 'working'
    }
  },
  {
    timestamps: true
  }
);

// Enforce compound index to prevent duplicate bookmarks for the same URL for a single user
bookmarkSchema.index({ userId: 1, url: 1 }, { unique: true });
// Add index for general search on fields
bookmarkSchema.index({ title: 'text', description: 'text', notes: 'text', url: 'text' });

module.exports = mongoose.model('Bookmark', bookmarkSchema);
