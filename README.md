# SmartBookmark - MERN Resource & Knowledge Platform

SmartBookmark is a production-quality, personal web-resource and knowledge management platform. It allows users to discover curated global resources, save their own bookmarks, organize them into public or private collections, search with advanced multi-field query filters, import/export browser archives, and analyze link health.

---

## Technical Stack
- **Backend**: Node.js, Express, Mongoose (MongoDB)
- **Frontend**: React (Vite), CSS Design System
- **Services**: Google Gemini AI (Automatic categorization, Tag suggestions, Article Summaries)
- **Security**: SSRF DNS blocking, JWT Access/Refresh Cookie strategy, Rate-limiting, Input Sanitation

---

## Directory Structure
```
smart_bookmark/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # Reusable and layout UI items
│   │   ├── context/        # Auth, Theme, and Notifications state containers
│   │   ├── pages/          # Login, Explore, Bookmarks list, Settings, Admin views
│   │   └── services/       # Fetch API wrapper (Silent Refresh Interceptor)
│   └── index.html
├── server/                 # Express backend API
│   ├── src/
│   │   ├── config/         # Cors, Env load, Database
│   │   ├── controllers/    # Bookmark, Auth, Collections, Admin actions
│   │   ├── jobs/           # Cron link health, Metadata resolutions
│   │   ├── models/         # Mongoose User, Bookmark, Collection schemas
│   │   ├── routes/         # Endpoints mapping
│   │   └── services/       # SSRF Scraper, Gemini AI integrations
└── README.md
```

---

## Installation & Setup

### 1. Prerequisites
- Node.js (>= 18)
- MongoDB running locally at `mongodb://localhost:27017`

### 2. Configure Environment Variables
Inside `server/.env`, configure variables:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/smartbookmark
JWT_SECRET=your_jwt_access_secret_change_me_in_production
JWT_REFRESH_SECRET=your_jwt_refresh_secret_change_me_in_production
AI_API_KEY=your_gemini_api_key_optional
```

### 3. Install Dependencies
Run from the root directory:
```bash
npm run install:all
```

### 4. Seed Platform Resources & Admins
Insert initial categories, tags, administrator logins, and curation resources:
```bash
npm run seed
```
- **Admin Login**: `admin@smartbookmark.com` / `adminpassword123`
- **Demo User Login**: `john@example.com` / `userpassword123`

### 5. Running the Application
Start the API server and Vite client concurrently in development mode:
```bash
npm run dev
```
The React frontend loads on `http://localhost:5173`.
The Express server runs on `http://localhost:5000`.

---

## Security Highlights

### SSRF Protection
The URL metadata endpoint resolves target hostnames using Node's `dns` module and compares them to a strict list of loopback and private network spaces (including IPv4 RFC 1918 ranges, IPv6 Unique Local ranges, and cloud metadata endpoints like `169.254.169.254`). Connections to disallowed IP ranges are blocked before any socket connections are established.

### Dual JWT Token Authentication
Authentication stores short-lived `accessTokens` in memory and sets long-lived `refreshTokens` in an `httpOnly`, `secure`, `sameSite=strict` cookie to guard against XSS and CSRF. Token refreshes are automatically triggered by the client-side fetch client interceptor.
