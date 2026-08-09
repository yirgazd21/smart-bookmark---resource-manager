# Architecture Design

The platform uses a modular MERN architecture with clear separation between concerns:

```
+--------------------------------------------------------+
|                      Client UI                         |
|                   (Vite + React)                       |
+---------------------------+----------------------------+
                            |
                     REST APIs (JSON)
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
|           (Collections, User Bookmarks,               |
|            Global Platform Resources)                 |
+--------------------------------------------------------+
```

## Layers
1. **Routing Layer**: Receives HTTP traffic and delegates to middlewares and controllers.
2. **Middleware Layer**: Enforces JWT authentications, rate limiting, and validator parse queries.
3. **Controller Layer**: Coordinates business requests, fetches database objects, and calls third-party APIs (Gemini/Scrapers).
4. **Service Layer**: Self-contained logic for DNS validation (SSRF block), Axios Scraper, and Gemini prompts.
5. **Database Model Layer**: Models representations with composite indexes and pre-save hooks.
