import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";

export async function POST(request: Request) {
  let body: { email?: string; reason?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const email = (body.email || "").trim().toLowerCase();
  if (!email.includes("@")) {
    return NextResponse.json({ ok: false, error: "Valid email is required" }, { status: 400 });
  }

  try {
    const sql = getSql();
    await sql`
      INSERT INTO email_suppressions (email, reason)
      VALUES (${email}, ${(body.reason || "User unsubscribed").slice(0, 160)})
      ON CONFLICT (email) DO NOTHING
    `;
    return NextResponse.json({ ok: true, message: "You have been unsubscribed from promotional emails." });
  } catch (err) {
    console.error("[api/email/unsubscribe] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to process unsubscribe" }, { status: 500 });
  }
}
