const mongoose = require('mongoose');
const connectDB = require('../config/database');

const fixIndexes = async () => {
  // Load env variables
  require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
  
  await connectDB();
  
  try {
    const db = mongoose.connection.db;
    const bookmarksCol = db.collection('bookmarks');
    const indexes = await bookmarksCol.indexes();
    console.log('Current indexes on bookmarks:', indexes);
    
    // Drop the obsolete unique index causing duplicates on null resourceId
    const resIdIndex = indexes.find(idx => idx.name === 'userId_1_resourceId_1');
    if (resIdIndex) {
      console.log('Found obsolete unique userId_1_resourceId_1 index. Dropping it...');
      await bookmarksCol.dropIndex('userId_1_resourceId_1');
      console.log('Dropped userId_1_resourceId_1 index successfully.');
    } else {
      console.log('No unique userId_1_resourceId_1 index found.');
    }
  } catch (err) {
    console.error('Error fixing indexes:', err);
  } finally {
    await mongoose.disconnect();
    console.log('MongoDB Disconnected.');
  }
};

fixIndexes();
