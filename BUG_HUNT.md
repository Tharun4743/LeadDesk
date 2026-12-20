# Part 3 — Bug Hunt & Corrected Implementation

## Security & Correctness Issues in the Vulnerable Snippet
1. **Plaintext password comparison:** Compares `req.body.password` directly in the DB query instead of verifying a `bcryptjs` hash.
2. **No input validation:** Does not validate `email` format or `password` presence/type.
3. **User enumeration:** Returns `'Wrong password for ' + req.body.email`, confirming whether an email exists.
4. **Raw user ID as auth cookie:** `res.cookie('auth', user._id)` can be trivially forged to impersonate any user.
5. **Missing cookie flags:** Lacks `httpOnly: true`, `secure: true` (in production), `sameSite: 'lax'`, and `maxAge`.
6. **No rate limiting:** Allows unlimited brute-force login attempts.
7. **No exception handling:** Unhandled DB errors crash or leak stack traces.
8. **Over-sharing user object:** Returns the entire `user` document (potentially including `password_hash`).
9. **No audit logging:** Failed/successful logins are not recorded.

## Corrected Implementation
See [src/app/api/auth/login/route.ts](file:///c:/Users/tharu/Downloads/LeadDesk/src/app/api/auth/login/route.ts) and [src/lib/auth.ts](file:///c:/Users/tharu/Downloads/LeadDesk/src/lib/auth.ts), which use `bcryptjs.compare()`, IP rate limiting, generic `"Invalid email or password"` errors, DB-backed `sessions` with HMAC-SHA256 signed `HttpOnly` cookies, and `audit_logs`.
