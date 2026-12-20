import { NextResponse } from "next/server";
import { validateEnquiryInput } from "@/lib/validation";
import { checkRateLimitPersistent } from "@/lib/rateLimit";
import { submitEnquiry } from "@/lib/leadService";
import { HONEYPOT_FIELD } from "@/lib/constants";

function clientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body", errors: {} },
      { status: 400 }
    );
  }

  const data = (typeof body === "object" && body !== null ? body : {}) as Record<
    string,
    unknown
  >;

  // 1. Honeypot check
  if (typeof data[HONEYPOT_FIELD] === "string" && data[HONEYPOT_FIELD] !== "") {
    return NextResponse.json({ ok: true, outcome: "created" });
  }

  // 2. Persistent rate limit (5 per IP per hour)
  const limit = await checkRateLimitPersistent(clientIp(request));
  if (!limit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: "Too many submissions. Please try again later.",
        resetAt: new Date(limit.resetAt).toISOString(),
      },
      { status: 429 }
    );
  }

  // 3. Validation
  const result = validateEnquiryInput(body);
  if (!result.valid || !result.value) {
    return NextResponse.json(
      { ok: false, error: "Validation failed", errors: result.errors },
      { status: 400 }
    );
  }

  // 4. Persist & notify
  try {
    const saved = await submitEnquiry(result.value);
    return NextResponse.json({
      ok: true,
      outcome: saved.outcome,
      leadId: saved.leadId,
      leadNumber: saved.leadNumber,
    });
  } catch (err) {
    console.error("[api/enquiries] submission failed:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to save enquiry. Please try again." },
      { status: 500 }
    );
  }
}
