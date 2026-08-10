# Security Engineering Audit

The following security mitigations are enforced throughout the platform layers:

---

## 1. SSRF Mitigation (Server-Side Request Forgery)
Any metadata-fetching scraper is vulnerable to requests targeting internal systems. We validate hostname DNS resolutions:
1. Parse input URL, validating the protocol is exclusively `http` or `https`.
2. Intercept DNS lookup using a custom `dns.lookup` callback.
3. Compare the resolved IP against a blocklist of private spaces (loopback, RFC 1918, RFC 4193, cloud metadata).
4. Restrict outgoing ports to standard web ports `80` and `443`.
5. Apply timeout constraints (5s) and maximum transfer limits (2MB).

---

## 2. Rate-Limiting
* **General API**: General limiters apply to all requests under `/api/` (300 requests / 15 mins).
* **Auth Protection**: Strict limiters apply to authentication paths under `/api/auth/` (30 attempts / 15 mins) to prevent brute-force credential stuffing.

---

## 3. Strict Input Sanitation
Express validator inputs filter and sanitize request payload attributes before passing them to Mongoose models. This shields the backend from NoSQL injection attacks.

---

## 4. Resource Isolation & Collaborative ACLs
* **Strict Bookmark Isolation**: Queries on user bookmarks always append the authenticated `{ userId: req.user._id }` condition, making it impossible for a user to query or edit another user's personal bookmark links.
* **Folder Collaborator ACL checks**: Collections utilize a shared access control list. Instead of checking owner ID alone, the system permits read/write actions on collections if:
  `{ $or: [{ userId: req.user._id }, { collaborators: req.user._id }] }`
* **Administrative Isolation**: Destructive actions (e.g. deleting a collection folder) or collaborator modifications (invites/removals) bypass the collaborator ACL and strictly require owner identity matching (`userId === req.user._id`).
