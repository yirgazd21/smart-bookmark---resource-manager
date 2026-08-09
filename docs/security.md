# Security Engineering Audit

The following security mitigations are enforced throughout the platform layers:

## 1. SSRF Mitigation (Server-Side Request Forgery)
Any metadata-fetching scraper is vulnerable to requests targeting internal systems. We validate hostname DNS resolutions:
1. Parse input URL, validating the protocol is exclusively `http` or `https`.
2. Intercept DNS lookup using a custom `dns.lookup` callback.
3. Compare the resolved IP against a blocklist of private spaces (loopback, RFC 1918, RFC 4193, cloud metadata).
4. Restrict outgoing ports to standard web ports `80` and `443`.
5. Apply timeout constraints (5s) and maximum transfer limits (2MB).

## 2. Rate-Limiting
- General limiters apply to all requests under `/api/` (300 requests / 15 mins).
- Strict limiters apply to authentication paths under `/api/auth/` (30 attempts / 15 mins) to prevent brute-force attacks.

## 3. Strict Input Sanitation
Express validators filter and normalize string inputs before passing payload attributes to Mongoose document methods, protecting against NoSQL injection.

## 4. Resource Isolation
Queries on user bookmarks and collections always append the authenticated `{ userId: req.user._id }` condition, making it impossible for a user to query or edit another user's personal resources.
