import { describe, it, expect } from "vitest";
import { signSessionToken, verifySessionToken } from "../src/lib/auth";

describe("auth session tokens", () => {
  it("signs and verifies a valid session token", () => {
    const token = signSessionToken({
      sid: "test-sid",
      userId: "user-123",
      email: "admin@leaddesk.local",
      name: "Admin",
      role: "super_admin",
    });
    const decoded = verifySessionToken(token);
    expect(decoded).not.toBeNull();
    expect(decoded?.userId).toBe("user-123");
    expect(decoded?.role).toBe("super_admin");
  });

  it("rejects tampered tokens", () => {
    const token = signSessionToken({
      sid: "test-sid",
      userId: "user-123",
      email: "admin@leaddesk.local",
      name: "Admin",
      role: "super_admin",
    });
    const tampered = token.slice(0, -4) + "XXXX";
    expect(verifySessionToken(tampered)).toBeNull();
  });
});
