# Part 3 — Bug Hunt & Corrected Implementation

## Bugs & security problems in the vulnerable snippet (one line each)

1. **Plaintext password comparison** — `findOne({ email, password })` compares the raw password in the DB query instead of verifying a `bcrypt` hash, so passwords are stored (and matched) in plaintext.
2. **No input validation** — `req.body.email` / `req.body.password` are used without checking type, presence, or format (a non-string body can crash the query or behave unexpectedly).
3. **User enumeration** — `'Wrong password for ' + req.body.email` confirms whether an email is registered; the error must be generic.
4. **Forged auth cookie** — `res.cookie('auth', user._id)` puts a predictable user ID in a plain cookie; anyone can set `auth=<someone else's id>` and become that user.
5. **Missing cookie flags** — no `httpOnly` (XSS can read it), no `secure` (sent over HTTP), no `sameSite` (CSRF), no `maxAge`/`expires`.
6. **No rate limiting** — unlimited login attempts allow brute-forcing any password.
7. **No error handling** — a DB failure throws an unhandled rejection and can leak stack traces to the client.
8. **Over-sharing the user object** — `res.json({ ok: true, user })` returns the whole document, which may include the password hash or internal fields.
9. **No audit logging** — successful and failed logins are not recorded, so breaches can't be investigated.
10. **No session expiry / revocation** — the cookie never expires and can't be invalidated server-side (no logout, no "log out all devices").

## Fixed version

```js
const bcrypt = require("bcryptjs");
const crypto = require("node:crypto");

// Simple per-IP rate limit: 10 attempts per 15 minutes.
const attempts = new Map(); // ip -> { count, windowStart }
const MAX_ATTEMPTS = 10;
const WINDOW_MS = 15 * 60 * 1000;

function rateLimited(ip) {
  const now = Date.now();
  const a = attempts.get(ip);
  if (!a || now - a.windowStart >= WINDOW_MS) {
    attempts.set(ip, { count: 1, windowStart: now });
    return false;
  }
  a.count += 1;
  return a.count > MAX_ATTEMPTS;
}

app.post("/api/login", async (req, res) => {
  try {
    // 1. Validate input (type + shape) before touching the DB.
    const { email, password } = req.body ?? {};
    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !/^\S+@\S+\.\S+$/.test(email) ||
      password.length < 1 ||
      password.length > 200
    ) {
      return res.status(400).json({ ok: false, error: "Invalid email or password" });
    }

    // 2. Rate limit by IP to stop brute force.
    const ip = req.headers["x-forwarded-for"]?.split(",")[0]?.trim() || req.ip;
    if (rateLimited(ip)) {
      return res.status(429).json({ ok: false, error: "Too many attempts. Try again later." });
    }

    // 3. Look up by email ONLY; verify the bcrypt hash separately.
    const user = await db.users.findOne({ email: email.toLowerCase() });

    // 4. Generic error for BOTH unknown email and wrong password
    //    (prevents user enumeration). Always run a dummy hash compare
    //    when the user is missing so timing doesn't leak existence.
    const hash = user?.password_hash ?? "$2a$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidin";
    const match = await bcrypt.compare(password, hash);
    if (!user || !match) {
      await db.audit_logs.insert({
        event: "LOGIN_FAILED",
        email: email.toLowerCase(),
        ip,
        at: new Date(),
      });
      return res.status(401).json({ ok: false, error: "Invalid email or password" });
    }

    // 5. Create a real server-side session; the cookie holds only an
    //    opaque random ID, never the user ID.
    const sid = crypto.randomBytes(32).toString("hex");
    await db.sessions.insert({
      id: sid,
      user_id: user._id,
      created_at: new Date(),
      expires_at: new Date(Date.now() + 8 * 60 * 60 * 1000), // 8 hours
    });

    // 6. Secure cookie flags.
    res.cookie("auth", sid, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 8 * 60 * 60 * 1000,
    });

    // 7. Return only safe fields — never the password hash.
    await db.audit_logs.insert({
      event: "LOGIN_SUCCESS",
      user_id: user._id,
      ip,
      at: new Date(),
    });
    return res.json({
      ok: true,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    // 8. Never leak internals; log server-side only.
    console.error("[login] unexpected error", err);
    return res.status(500).json({ ok: false, error: "Something went wrong" });
  }
});
```

> The production LeadDesk codebase implements the same fixes in TypeScript:
> `bcryptjs.compare()` + per-IP rate limiting + generic `"Invalid email or password"`
> + DB-backed `sessions` table + HMAC-SHA256 signed `HttpOnly`/`SameSite`/`Secure`
> cookies + `audit_logs` — see `src/app/api/auth/login/route.ts` and `src/lib/auth.ts`.