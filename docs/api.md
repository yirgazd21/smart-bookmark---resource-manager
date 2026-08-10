# REST API Documentation

## Auth Endpoints
* `POST /api/auth/register` - Create a user account (with preference interests).
* `POST /api/auth/login` - Authenticate credentials and return token payloads.
* `POST /api/auth/logout` - Clear the httpOnly refresh cookie session.
* `POST /api/auth/refresh` - Request a new short-lived access JWT token.
* `GET /api/auth/me` - Fetch the profile of the currently logged-in user.

## Bookmarks Endpoints
* `GET /api/bookmarks` - Paginated personal list (filters: search, category, tag, isFavorite, isRead, subcategory, pricing).
* `POST /api/bookmarks` - Add a new bookmark.
* `GET /api/bookmarks/:id` - Fetch bookmark details.
* `PATCH /api/bookmarks/:id` - Update bookmark fields (title, tags, favorites, read progress, etc.).
* `DELETE /api/bookmarks/:id` - Delete bookmark.
* `POST /api/bookmarks/analyze` - Parse website metadata (Axios pinger) and generate AI categorizations, tag suggestions, and summaries.

## Resources Endpoints (Explore)
* `GET /api/resources` - Query curated platform resources (supports balanced category interleaving pagination, subcategory, and pricing filters).
* `GET /api/resources/:id` - Fetch platform resource details.
* `POST /api/resources/:id/save` - Copy/save platform resource details to private bookmarks list.

## Collections Endpoints
* `GET /api/collections` - Retrieve collections (folders owned by user or shared with them as a collaborator).
* `POST /api/collections` - Create a folder collection.
* `GET /api/collections/:id` - Get collection details.
* `PATCH /api/collections/:id` - Update collection fields (co-managers can update bookmarks).
* `DELETE /api/collections/:id` - Delete a collection folder (owner only).
* `POST /api/collections/:id/bookmarks` - Associate a bookmark with a collection folder.
* `DELETE /api/collections/:id/bookmarks/:bookmarkId` - Remove a bookmark association.
* `GET /api/collections/shared/:identifier` - Public view access to shared collection bookmarks.

### Collection Collaborators (New)
* `POST /api/collections/:id/collaborators` - Invite a collaborator using their email or username (owner only).
* `DELETE /api/collections/:id/collaborators/:userId` - Revoke collaborator access (owner only).

## Search & Q&A Endpoints
* `GET /api/search` - Unified partial keyword index match across title, description, url, tags, and notes.
* `POST /api/search/ai-chat` (New) - Chat conversation assistant. Feed bookmarks context list to Gemini and prompt responses with clickable links.

## Link Health Endpoints (New)
* `GET /api/health/broken` - Fetch user's broken/offline bookmarks.
* `DELETE /api/health/broken` - Batch-delete all unreachable bookmarks.

## Dashboard Endpoint
* `GET /api/dashboard/stats` - Fetch dashboard count states, categories distribution overview, recent logs, and interests recommendations.

## Import / Export Endpoints
* `POST /api/import/preview` - Upload browser HTML bookmark files and get parsed preview listings.
* `POST /api/import/confirm` - Batch save previewed bookmarks to the database.
* `GET /api/export` - Export private bookmarks library as an HTML file.
