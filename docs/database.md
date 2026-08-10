# Database Schema Documentation

Mongoose Schemas are defined in `server/src/models/` and utilize indexes for fast lookups.

---

## Main Collections

### 1. User (`User.js`)
* `username`: String (Unique, Indexed)
* `email`: String (Unique, Indexed)
* `password`: String (Hashed with bcryptjs)
* `role`: String ('USER' | 'ADMIN')
* `preferences`: [String] (Topics selected at signup)

### 2. PlatformResource (`PlatformResource.js`)
* `title`: String (Indexed)
* `url`: String (Unique, Indexed)
* `description`: String
* `summary`: String (1-sentence AI concise summary)
* `category`: ObjectId (Ref Category, Indexed)
* `subcategory`: String
* `pricing`: String ('free' | 'paid' | 'freemium' | 'unknown')
* `tags`: [ObjectId] (Ref Tag)
* `logo`: String (Favicon URL)
* `thumbnail`: String (Preview image URL)
* `status`: String ('ACTIVE' | 'DRAFT' | 'ARCHIVED')
* `featured`: Boolean
* `published`: Boolean
* `saveCount`: Number

### 3. Bookmark (`Bookmark.js`)
* `userId`: ObjectId (Ref User, Indexed)
* `platformResourceId`: ObjectId (Ref PlatformResource, Optional)
* `url`: String (Normalized)
* `title`: String (Indexed)
* `description`: String
* `summary`: String (1-sentence AI concise summary)
* `category`: ObjectId (Ref Category, Indexed)
* `subcategory`: String
* `pricing`: String ('free' | 'paid' | 'freemium' | 'unknown')
* `tags`: [ObjectId] (Ref Tag)
* `notes`: String (Indexed)
* `favicon`: String (Favicon URL)
* `thumbnail`: String (Preview image URL)
* `isFavorite`: Boolean (Indexed)
* `isRead`: Boolean (Indexed)
* `visitCount`: Number
* `lastVisitedAt`: Date
* `healthStatus`: String ('working' | 'redirected' | 'broken' | 'unknown', default 'working')

* **Compound Index**: `{ userId: 1, url: 1 }` (Enforces unique URL bookmark checks per user).
* **Text Index**: `{ title: 'text', description: 'text', notes: 'text', url: 'text' }` for partial keyword matching.

### 4. Collection (`Collection.js`)
* `userId`: ObjectId (Ref User, Indexed)
* `name`: String
* `slug`: String
* `description`: String
* `bookmarks`: [ObjectId] (Ref Bookmark)
* `isPublic`: Boolean (Indexed)
* `collaborators`: [ObjectId] (Ref User, Indexed)

* **Compound Index**: `{ userId: 1, slug: 1 }` (Enforces unique slugs per folder namespace).

### 5. Category (`Category.js`)
* `name`: String (Unique)
* `slug`: String (Unique)
* `icon`: String (Lucide icon name representation)
* `description`: String

### 6. Tag (`Tag.js`)
* `name`: String (Unique)
* `slug`: String (Unique)

### 7. Notification (`Notification.js`)
* `userId`: ObjectId (Ref User, Indexed)
* `title`: String
* `message`: String
* `type`: String ('info' | 'success' | 'warning' | 'error')
* `isRead`: Boolean (Indexed)

### 8. ActivityLog (`ActivityLog.js`)
* `userId`: ObjectId (Ref User, Indexed)
* `action`: String (e.g. 'bookmark_created', 'visit')
* `details`: Object
