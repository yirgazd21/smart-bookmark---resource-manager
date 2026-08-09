# REST API Documentation

## Auth Endpoints
- `POST /api/auth/register` - Create user
- `POST /api/auth/login` - Authenticate credentials and return tokens
- `POST /api/auth/logout` - Clear refresh cookie session
- `POST /api/auth/refresh` - Request new access JWT token
- `GET /api/auth/me` - Fetch profile

## Bookmarks Endpoints
- `GET /api/bookmarks` - Paginated personal list (filters: search, category, tag, isFavorite, isRead)
- `POST /api/bookmarks` - Add bookmark
- `GET /api/bookmarks/:id` - Fetch bookmark details
- `PATCH /api/bookmarks/:id` - Update bookmark fields
- `DELETE /api/bookmarks/:id` - Delete bookmark
- `POST /api/bookmarks/ai-suggest` - Extract metadata and fetch AI predictions (category, tags, summaries)

## Resources Endpoints (Explore)
- `GET /api/resources` - Query curated platform resources
- `GET /api/resources/:id` - Fetch platform resource details
- `POST /api/resources/:id/save` - Save platform resource to My Bookmarks library

## Collections Endpoints
- `GET /api/collections` - Get folders
- `POST /api/collections` - Create folder
- `GET /api/collections/:id` - Get folder details
- `PATCH /api/collections/:id` - Update folder fields
- `DELETE /api/collections/:id` - Delete folder
- `POST /api/collections/:id/bookmarks` - Link bookmark to folder
- `DELETE /api/collections/:id/bookmarks/:bookmarkId` - Unlink bookmark
- `GET /api/collections/shared/:identifier` - Public access to shared collection bookmarks

## Search Endpoint
- `GET /api/search` - Unified search matches keywords, categories, and tags

## Dashboard Endpoint
- `GET /api/dashboard/stats` - Fetch dashboard statistics, recommendations and categories overview

## Import / Export Endpoints
- `POST /api/import/preview` - Upload file and get parsed preview
- `POST /api/import/confirm` - Batch save previewed bookmarks
- `GET /api/export` - Export bookmarks in HTML, JSON, or CSV
