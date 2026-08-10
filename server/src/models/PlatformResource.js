const mongoose = require('mongoose');

const platformResourceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide a title'],
      trim: true,
      index: true
    },
    url: {
      type: String,
      required: [true, 'Please provide a URL'],
      unique: true,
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
    logo: {
      type: String,
      default: ''
    },
    thumbnail: {
      type: String,
      default: ''
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'ARCHIVED', 'DRAFT'],
      default: 'ACTIVE'
    },
    featured: {
      type: Boolean,
      default: false
    },
    published: {
      type: Boolean,
      default: true
    },
    saveCount: {
      type: Number,
      default: 0
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('PlatformResource', platformResourceSchema);
