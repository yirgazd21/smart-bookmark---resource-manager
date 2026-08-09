# Authentication Strategy

The platform implements a stateless JWT token architecture with secure cookie storage:

```
[Client]                                 [Express Server]
   |                                            |
   |---- Login/Register Credentials ----------->|
   |                                            |
   |<--- HTTP-Only Refresh Token Cookie --------|
   |<--- Response Body: Access Token JWT -------|
   |                                            |
   |---- Request + Auth: Bearer Access Token -->|
   |                                            |
   |---- 401 Unauthorized (Expired Access) ---->|
   |                                            |
   |---- Refresh Req (cookie cookie sent) ------>|
   |                                            |
   |<--- Response Body: New Access Token JWT ---|
```

## Security Benefits
- **XSS Mitigation**: The long-lived `refreshToken` is locked in an `httpOnly` cookie and is inaccessible via Client-side JS scripts.
- **CSRF Mitigation**: Cookies are configured with `SameSite=Strict`, preventing browser execution on cross-site requests.
- **Short-Lived Access**: The `accessToken` is stored in client memory and expires in 15 minutes, limiting exposure if intercepted.
