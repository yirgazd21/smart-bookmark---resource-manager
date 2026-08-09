# Database Schema Documentation

Mongoose Schemas are defined in `server/src/models/` and utilize indexes for fast lookups.

## Main Collections

### 1. User
- `username`: String (Unique, Indexed)
- `email`: String (Unique, Indexed)
- `password`: String (Hashed with bcryptjs)
- `role`: String ('USER' | 'ADMIN')

### 2. PlatformResource
- `title`: String
- `url`: String (Unique, Indexed)
- `description`: String
- `category`: ObjectId (Ref Category)
- `tags`: [ObjectId] (Ref Tag)
- `status`: String ('ACTIVE' | 'DRAFT' | 'ARCHIVED')
- `featured`: Boolean
- `published`: Boolean
- `saveCount`: Number

### 3. Bookmark
- `userId`: ObjectId (Ref User, Indexed)
- `platformResourceId`: ObjectId (Ref PlatformResource, Optional)
- `url`: String (Normalized)
- `title`: String
- `description`: String
- `category`: ObjectId (Ref Category)
- `tags`: [ObjectId] (Ref Tag)
- `notes`: String
- `isFavorite`: Boolean
- `isRead`: Boolean
- `visitCount`: Number
- `lastVisitedAt`: Date
- `healthStatus`: String ('working' | 'redirected' | 'broken' | 'unknown')

*Uniqueness*: Enforced using compound unique index `{ userId: 1, url: 1 }` to prevent duplicate bookmarks for the same URL *per user*.
*Search index*: Text index defined on `{ title: 'text', description: 'text', notes: 'text', url: 'text' }`.
