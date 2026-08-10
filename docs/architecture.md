# Technical Architecture Manual

This document details the architectural design, security protections, and algorithmic implementation patterns used inside the SmartBookmark platform.

---

## 1. Modular Layer Overview

The codebase is split into separated layers to maintain decoupling and clean testing borders:

```
+--------------------------------------------------------+
|                      Client UI                         |
|                   (Vite + React)                       |
+---------------------------+----------------------------+
                            |
                   Rest APIs (JSON)
                            |
+---------------------------v----------------------------+
|                    Express App                         |
|                     (Node.js)                          |
+---------------------------+----------------------------+
                            |
                      Mongoose Layer
                            |
+---------------------------v----------------------------+
|                    MongoDB Store                       |
+--------------------------------------------------------+
```

1. **Routing Layer (`server/src/routes/`)**: Exposes REST interfaces. Handles HTTP parameter validation before executing business actions.
2. **Middleware Layer (`server/src/middleware/`)**: Performs session authentications, logs telemetry events, intercepts rate-limits, and catches global exceptions.
3. **Controller Layer (`server/src/controllers/`)**: Orchestrates business logic, queries database models, and triggers third-party integrations.
4. **Service Layer (`server/src/services/`)**: Encapsulates self-contained utility algorithms like DNS resolutions (SSRF checks), page scrapers, and Gemini API query calls.
5. **Database Model Layer (`server/src/models/`)**: Defines Schema rules, unique composite index keys, and pre-save triggers.

---

## 2. Advanced Feature Flowcharts & Logic

### A. SSRF DNS Blocking Scraper
To prevent Server-Side Request Forgery (SSRF) when parsing metadata for bookmarks, the server resolves URLs using standard lookup logic and screens them before making connections:

```
URL Scrape Request ---> Parse Hostname (e.g. localhost)
                               |
                      Resolve Host IPs (DNS Lookup)
                               |
                Is IP in disallowed list?
                (Loopback, RFC 1918 Private ranges, Link-local, IPv6 Local)
                 /                           \
               YES                            NO
               /                                \
        Block Connection                 Fetch Web Content
    (Abort with Forbidden)           (Retrieve title, favicon)
```

### B. Dual-Token JWT Authentication Rotation
Session security splits token storage:
* **Access Token**: Short-lived (15 minutes), stored purely in memory in React context to protect against XSS extraction.
* **Refresh Token**: Long-lived (7 days), stored in a HTTP-only, Secure, SameSite=Strict cookie.
* **Silent Refresh**: When the access token expires, the client-side Fetch Interceptor catches the 401 response and automatically calls `/api/auth/refresh` behind the scenes, using the HTTP-only cookie to obtain a fresh access token without interrupting the user.

### C. Link Health scanner
The Link Health daemon monitors bookmark reachability in the background:
* **Background Check**: A node-cron scheduler pings bookmark URLs in batches of 30.
* **Axios Ping**: Performs a `HEAD` request (falling back to `GET` on error) with a 5-second timeout.
* **Transitions**: If status shifts from working to broken, it registers an in-app Alert `Notification` database document.
* **Cleanup Workspace**: The user can view these broken bookmarks in the **Link Health Scan** panel and delete them in batches or individually.

### D. Collaborative Folder Permissions
Collections support multiple managers:
* **Schema Reference**: `collaborators: [{ type: ObjectId, ref: 'User' }]`
* **Access Control Matrix**:
  * **Owner**: Read, Write, Invite/Remove Collaborators, Toggle public/private, and Delete Folder.
  * **Collaborator**: Read, Write (Add/Remove private bookmarks in the collection).
  * **Other Users**: View-only access if `isPublic === true`, otherwise blocked (404/403).

### E. Gemini Search Q&A Assistant
The chat assistant lets users query their saved knowledge bases using natural language:
1. **Fetch Context**: The server queries all bookmarks belonging to the user.
2. **Context Compression**: Package details (Title, URL, Category, Tags, Notes) into a clean, markdown-friendly context payload.
3. **Gemini Query**: Prompts `gemini-1.5-flash` with the context and the user's question, instructing it to return replies using clickable markdown links to reference their saved pages.
4. **Anchor Render**: The frontend parses the assistant's markdown text and converts `[Label](url)` matches into actual HTML anchors (`target="_blank"`), keeping references interactive.

### F. Balanced Category Interleaving
When browsing "All Topics", standard database queries would return almost exclusively AI resources due to the heavily skewed seed data (500+ AI resources vs. ~20 non-AI resources). The interleaving system solves this:
1. Fetch all resources matching the search filters.
2. Group them by their category slug in memory.
3. Interleave the groups round-robin (e.g. taking 1 item from Group A, Group B, Group C, etc.).
4. Slice and return the resulting mixed array for the active page.
