# SmartBookmark - System Details & User Functionality

This document details all user-facing features, tools, and services provided by the SmartBookmark platform, outlining exactly what users can do and how the platform serves them.

---

## 1. Onboarding & Personalization

### User Registration & Security
* **Secure Signup**: Users can create an account with a unique username, email, and password.
* **Password Visibility Toggle**: Interactive Eye/EyeOff icons on the Login and Register forms let users preview or hide their password input, preventing typing errors.
* **Interests Personalization Onboarding**: During signup, users select their topics of interest (e.g. AI, Programming, Design, Cloud, Developer Tools). These preferences are saved to customize their resource recommendations on the homepage dashboard.

### Secure Authentication
* **Protected Login**: Standard JWT verification ensures sessions are secure.
* **Session Persistence**: Access tokens refresh silently in the background, preventing users from being logged out during active use.

---

## 2. Personal Bookmarks Library

### Bookmark Management
* **Instant URL Metadata Scraping**: Paste any URL, and the server automatically scrapes the page title, description, and website favicon.
* **AI Summary Generation**: On url entry, Gemini generates a 1-sentence concise description of the website. This AI summary is saved and displayed on bookmark cards for quick readability.
* **Fast Debounced Search**: A search box filters bookmarks as you type, updating results instantly without requiring button clicks.
* **Bookmark Customization**: Add personal tags, categorize bookmarks, and write private notes/reminders on each bookmark card.
* **Progress & Favoriting Controls**:
  * **Favorites**: Toggle a star icon to mark bookmarks as favorites.
  * **Read Status**: Toggle a checkmark icon to track articles you have read vs. unread list.
* **Visit Statistics**: Tracks how many times you have clicked a bookmark and logs the last-visited timestamp.

---

## 3. Folders & Collaborative Workspaces

### Collection Management
* **Custom Folders**: Create collections to group related bookmarks (e.g. "React Assets", "Design Assets").
* **Visibility Toggles**: Mark folders as private (for personal use) or public (generates a public shareable URL).
* **Public Link Sharing**: Copy and share folder URLs with non-registered users, letting them view your list in a view-only template.

### Collaborative Folders (Co-Management)
* **Invite Collaborators**: Invite other registered users to edit a collection by typing their username or email.
* **Shared Folder Management**: Invited collaborators can view, add, and remove bookmarks inside the shared folder.
* **Owner Isolation Security**: Collaborators can co-manage bookmarks, but only the folder owner has permissions to delete the folder, invite others, or change the public/private settings.

---

## 4. Platform Resource Explorer

### Curated Resources Directory
* **Explore Directory**: Browse global web-resources curated by administrators.
* **Instant Copy-to-Library**: Save any public explore resource to your personal bookmarks with a single click.
* **Multi-Tier Navigation Sidebar**: A collapsible sidebar panel lets you browse categories, expand subcategories (e.g. Image Generators under AI Tools), and filter by pricing tiers.
* **Pricing Filters**: Filter resources by `Free`, `Freemium`, and `Paid` tiers.
* **Category Interleaving**: Ensures that heavily populated categories do not drown out smaller categories. On the general homepage, the platform shuffles entries round-robin so that you see a diverse mix of categories.

---

## 5. Gemini AI Chat Assistant

### Chat with your Library
* **Natural Language Queries**: A dedicated chat window inside the Search tab lets you talk with Gemini about your saved resources (e.g. *"What React learning websites do I have saved?"*, *"Summarize my design tools"*).
* **Contextual Bookmarks References**: Gemini reads your library data and answers by embedding clickable markdown links that directly open your saved bookmarks.
* **Suggested Prompt Pills**: Clickable pill tags let users run common queries immediately (e.g. *"Which of my bookmarks are offline?"*).

---

## 6. Link Health Scanner

### Library Cleaning Tools
* **Broken Link Scans**: A dedicated scan workspace page aggregates total healthy vs. broken bookmarks.
* **Automated Background Pinger**: The server checks website URLs in the background. If a website goes offline (DNS timeout, 404, 500 error), the system flags it.
* **Offline Alert Notifications**: When the server detects that a saved website is broken, it triggers an in-app bell notification warning you that the link has gone offline.
* **One-Click Batch Cleanup**: Prune dead bookmarks in one click using the "Batch Clean Dead Links" button.

---

## 7. Import & Export Services

### Browser Portability
* **HTML Import Parser**: Import HTML bookmark files exported from Google Chrome, Safari, Firefox, or Brave.
* **Import Preview Layout**: Preview import files and confirm lists before saving them to your library.
* **HTML Backup Export**: Download your entire bookmarks database as a browser-compatible HTML file to back up your links.

---

## 8. Interface Settings & Layout Controls

### UI Customization
* **Dark & Light Themes**: Smooth animations toggle between Dark and Light color palettes.
* **Collapsible Navigation Sidebar**: Compress the left sidebar into an icons-only view to maximize screen space.
* **Bell Notifications Panel**: View warning notices and check off read notifications.
