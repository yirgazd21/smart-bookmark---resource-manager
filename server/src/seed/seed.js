const mongoose = require('mongoose');
const env = require('../config/env');
const User = require('../models/User');
const Category = require('../models/Category');
const Tag = require('../models/Tag');
const PlatformResource = require('../models/PlatformResource');

const seedCategories = require('./categories');
const seedResources = require('./resources');

const runSeed = async () => {
  try {
    console.log('[Seed] Starting database seeding...');
    
    // Connect to database
    await mongoose.connect(env.MONGODB_URI);
    console.log('[Seed] MongoDB Connected.');

    // 1. Clear existing data
    console.log('[Seed] Clearing existing collections...');
    await User.deleteMany({});
    await Category.deleteMany({});
    await Tag.deleteMany({});
    await PlatformResource.deleteMany({});

    // 2. Create Default Admin User
    console.log('[Seed] Creating Default Admin User...');
    const admin = await User.create({
      username: 'admin',
      email: 'admin@smartbookmark.com',
      password: 'adminpassword123', // Will be hashed by user pre-save hook
      role: 'ADMIN'
    });
    console.log(`[Seed] Admin user created: ${admin.email}`);

    // Create Default regular User for testing/demonstration
    const testUser = await User.create({
      username: 'johndoe',
      email: 'john@example.com',
      password: 'userpassword123',
      role: 'USER'
    });
    console.log(`[Seed] Demo user created: ${testUser.email}`);

    // 3. Create Categories
    console.log('[Seed] Seeding categories...');
    const categoriesMap = {};
    for (const cat of seedCategories) {
      const createdCat = await Category.create(cat);
      categoriesMap[cat.slug] = createdCat;
    }
    console.log(`[Seed] Created ${Object.keys(categoriesMap).length} categories.`);

    // 4. Create unique Tags
    console.log('[Seed] Extracting and seeding tags...');
    const tagNames = new Set();
    seedResources.forEach((res) => {
      if (res.tags) {
        res.tags.forEach((tag) => tagNames.add(tag.toLowerCase()));
      }
    });

    const tagsMap = {};
    for (const tagName of tagNames) {
      const slug = tagName.replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      const createdTag = await Tag.create({ name: tagName, slug });
      tagsMap[tagName] = createdTag;
    }
    console.log(`[Seed] Created ${Object.keys(tagsMap).length} unique tags.`);

    // 5. Create Platform Resources
    console.log('[Seed] Seeding platform resources...');
    let resourcesCount = 0;
    for (const res of seedResources) {
      const categoryObj = categoriesMap[res.categorySlug];
      if (!categoryObj) {
        console.warn(`[Seed] Category slug '${res.categorySlug}' not found for resource '${res.title}'. Skipping.`);
        continue;
      }

      const tagIds = (res.tags || []).map((t) => tagsMap[t.toLowerCase()]).filter(Boolean).map((t) => t._id);

      await PlatformResource.create({
        title: res.title,
        url: res.url,
        description: res.description,
        category: categoryObj._id,
        subcategory: res.subcategory || '',
        pricing: res.pricing || 'unknown',
        tags: tagIds,
        logo: res.logo || '',
        thumbnail: res.thumbnail || '',
        status: 'ACTIVE',
        featured: Math.random() > 0.6, // Feature some random resources for layout testing
        published: true,
        createdBy: admin._id,
        saveCount: Math.floor(Math.random() * 50) // Mock some saves
      });
      resourcesCount++;
    }

    console.log(`[Seed] Seeding completed. Created ${resourcesCount} platform resources.`);
    process.exit(0);
  } catch (error) {
    console.error(`[Seed] Error seeding database: ${error.message}`);
    console.error(error.stack);
    process.exit(1);
  }
};

runSeed();
