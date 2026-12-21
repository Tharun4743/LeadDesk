import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import type { UserRole } from "./constants";

export interface SessionPayload {
  sid: string;
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  purpose?: "staff" | "tracking";
  exp: number;
}

const DEFAULT_TTL_SECONDS = 60 * 60 * 24; // 1 day
const REMEMBER_ME_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

export function hashToken(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

export function hashOtp(code: string): string {
  const otpSecret = process.env.OTP_HMAC_SECRET || getSessionSecret();
  return crypto.createHmac("sha256", otpSecret).update(`otp:${code}`).digest("hex");
}

export function validatePasswordStrength(password: string, minLength = 8): string | null {
  const effectiveMin = Math.max(8, minLength);
  if (password.length < effectiveMin) return `Password must be at least ${effectiveMin} characters.`;
  if (!/[A-Z]/.test(password)) return "Password must include an uppercase letter.";
  if (!/[a-z]/.test(password)) return "Password must include a lowercase letter.";
  if (!/[0-9]/.test(password)) return "Password must include a number.";
  return null;
}

function getSessionSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("ADMIN_SESSION_SECRET must be set (min 16 chars) in production.");
    }
    return "dev-only-insecure-secret-change-me";
  }
  return secret;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signSessionToken(
  user: Omit<SessionPayload, "exp">,
  rememberMe = false,
  customTtlSeconds?: number
): string {
  const ttl =
    typeof customTtlSeconds === "number" && customTtlSeconds > 0
      ? customTtlSeconds
      : rememberMe
        ? REMEMBER_ME_TTL_SECONDS
        : DEFAULT_TTL_SECONDS;
  const payload: SessionPayload = {
    ...user,
    exp: Math.floor(Date.now() / 1000) + ttl,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SessionPayload;
    if (!payload.userId || !payload.role || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}
