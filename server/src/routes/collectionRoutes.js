const express = require('express');
const {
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
} = require('../controllers/collectionController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Public route for public shared collections
router.get('/shared/:identifier', getSharedCollection);

// Private routes below
router.use(authMiddleware);

router.route('/')
  .get(getCollections)
  .post(createCollection);

router.route('/:id')
  .get(getCollectionById)
  .patch(updateCollection)
  .delete(deleteCollection);

router.post('/:id/bookmarks', addBookmark);
router.delete('/:id/bookmarks/:bookmarkId', removeBookmark);

router.post('/:id/collaborators', addCollaborator);
router.delete('/:id/collaborators/:userId', removeCollaborator);

module.exports = router;
