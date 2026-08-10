# SmartBookmark - MERN Resource & Knowledge Platform

SmartBookmark is a production-quality, personal web-resource and knowledge management platform. It allows users to discover curated global resources, save their own bookmarks, organize them into public or private collections, search with advanced multi-field query filters, import/export browser archives, analyze link health, and chat with their library using Gemini AI.

---

## Technical Stack
* **Backend**: Node.js, Express, Mongoose (MongoDB)
* **Frontend**: React (Vite), CSS Design System
* **AI Engine**: Google Gemini API (`gemini-1.5-flash` for automatic category assignment, tag generation, 1-sentence summaries, and conversational library Q&A)
* **Security**: SSRF DNS blocking, dual-token JWT Cookie strategy (Access in-memory, Refresh in `httpOnly` secure cookie), Rate-limiting, and Input Sanitation

---

## Key Features

### 🌟 Standard Core
1. **Interactive Dashboard**: Aggregates bookmarking stats, recent activity logs, and interests-based resource recommendations.
2. **Platform Explorer**: A public directory of resource categories (AI Tools, Education, Developer Tools, etc.) with subcategory mappings, pricing badges (`free`, `freemium`, `paid`), sorting options, and debounced instant search.
3. **Bookmark Management**: Edit bookmark details, toggle star favorites, mark read status, add tags, and write custom notes.
4. **HTML Import/Export**: Upload browser bookmark files (Chrome, Safari, Firefox HTML exports) and download local library exports.
5. **Browser Metadata Scraper**: Input any URL and the system automatically fetches its title, description, and favicon.

### 🚀 Advanced Features (Newly Implemented)
* **Link Health Scan Workspace**: A centralized page detailing online vs. unreachable dead bookmarks (DNS errors, 404/500 codes) monitored by background pingers, offering single-button batch pruning.
* **Collaborative Folders**: Invite other users to folders by username or email. Collaborators can view and add/remove bookmarks, while folder settings and deletion rights remain restricted to the owner.
* **AI Q&A Chat Assistant**: A conversational panel integrated into the Search page. Feed your saved resources as context to Gemini to ask questions like *"What React resources do I have?"* or *"Summarize my Cloud folder"*.
* **Persistent AI Summaries**: Stores Gemini-generated 1-sentence professional summary taglines on bookmarks, rendering them on cards for immediate scannability.
* **Category Balanced Interleaving**: Prevents dominant categories (e.g. AI tools) from drowning out other topics. Uses a round-robin interleaving algorithm on general directories to ensure balanced topic mixtures.

---

## Directory Structure
```
smart_bookmark/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # Layout templates & reusable UI elements (Buttons, Spinner, Modals)
│   │   ├── context/        # Global states (Auth, Theme, Notification contexts)
│   │   ├── pages/          # Login, Register, Explore, Bookmarks, Collections, LinkHealth, Search
│   │   ├── hooks/          # useDebounce and other utility listeners
│   │   └── services/       # Fetch API client (JWT refresh-token interceptors)
│   └── index.html
├── server/                 # Express backend API
│   ├── src/
│   │   ├── config/         # Environment vars, Database connectors, CORS configurations
│   │   ├── controllers/    # Request handlers (auth, bookmarks, collections, health, search)
│   │   ├── jobs/           # Cron runners (Background Scraper and Link Health pinger)
│   │   ├── middleware/     # Auth checks, error boundary catchers, rate limiters
│   │   ├── models/         # Mongoose Schemas (User, Bookmark, Collection, Notification, Tag, Category)
│   │   ├── routes/         # Endpoint mappings (/api/auth, /api/bookmarks, /api/health, etc.)
│   │   └── services/       # Scraper engines, DNS validators, Gemini AI sdk wrappers
└── README.md
```

---

## How It Works (System Architecture & Flows)

### 1. Link Health Pinger & alerts
```
[Cron Job (6h/12h)] ---> Batch fetches older check timestamps (30 items)
                                |
                   URL host parsed and validated
                                |
                  Pings URL (HEAD request -> fallback GET)
                                |
       Saves Status ('working' | 'redirected' | 'broken')
                                |
       (If newly broken) -> Creates in-app Notification Alert
```

### 2. Gemini AI suggestion engine
```
URL pasted ---> Scraper retrieves metadata (Title, Description, Favicon)
                     |
        Prompts Gemini Generative Model (gemini-1.5-flash)
                     |
        Concurrently Suggests:
          - Best Category Slug (e.g. 'programming')
          - 3-5 Relevant Tags (e.g. ['frontend', 'react'])
          - 1-Sentence Concise Summary (max 20 words)
                     |
        Populates fields in frontend form for user review
                     |
        Saved persistently in Database (summary & tags)
```

### 3. AI Q&A Search Assistant
When you query the Chat Assistant on the Search page, the server fetches all your saved bookmark records (Title, URL, Description, Tags, Notes, Health). It packages them into an structured context prompt and asks Gemini to answer your question by referencing your specific bookmarks using clickable markdown links.

### 4. Balanced Category Interleaving
To prevent a heavily populated category from taking over Page 1 on the "All Topics" explorer, the backend groups all matches by category slug in memory and loops through them in a round-robin fashion (taking 1 item from Group A, 1 from Group B, 1 from Group C, and so on) before applying pagination slicing.

---

## Installation & Setup

### 1. Prerequisites
* Node.js (>= 18)
* MongoDB running locally at `mongodb://localhost:27017`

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
* **Admin Login**: `admin@smartbookmark.com` / `adminpassword123`
* **Demo User Login**: `john@example.com` / `userpassword123`

### 5. Running in Development
Start the API server and Vite client concurrently in development mode:
```bash
npm run dev
```
* The React frontend loads on `http://localhost:5173`.
* The Express server runs on `http://localhost:5000` (API proxy).

---

## Production Deployment

This application is ready to deploy as a unified service. In production, the Express backend serves the React frontend statically.

### 1. Compile and Run Locally (Production Check)
To test the production build locally:
1. Set the Node environment to production:
   * **Linux/macOS**: `export NODE_ENV=production`
   * **Windows (CMD)**: `set NODE_ENV=production`
2. Build the client and start the server:
   ```bash
   npm run build
   npm start
   ```
3. Open `http://localhost:5000` in your browser. The Express server is now running both the API endpoints and serving the React frontend.

### 2. Deploying to Cloud Platforms (Render, Heroku, VPS)
* **Build Command**: `npm run install:all` (This installs server/client dependencies and builds static assets in one step).
* **Start Command**: `npm start`
* **Environment Variables**:
  * Set `NODE_ENV=production`
  * Set `PORT=5000` (or leave empty to let the server bind to the host's port)
  * Provide `MONGODB_URI`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, and `AI_API_KEY`.
