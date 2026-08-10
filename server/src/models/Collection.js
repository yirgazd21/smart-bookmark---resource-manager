const mongoose = require('mongoose');

const collectionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    name: {
      type: String,
      required: [true, 'Please provide a collection name'],
      trim: true
    },
    slug: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      default: ''
    },
    bookmarks: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Bookmark'
      }
    ],
    isPublic: {
      type: Boolean,
      default: false,
      index: true
    },
    collaborators: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ]
  },
  {
    timestamps: true
  }
);

// Enforce unique slugs *per user* for clean routing (e.g. user-a/collection-slug)
collectionSchema.index({ userId: 1, slug: 1 }, { unique: true });

module.exports = mongoose.model('Collection', collectionSchema);
