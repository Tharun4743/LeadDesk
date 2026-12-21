import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { hashOtp, signSessionToken } from "@/lib/auth";
import { checkRateLimitPersistent } from "@/lib/rateLimit";
import { getClientIp } from "@/lib/audit";

export const TRACKING_COOKIE_NAME = "leaddesk_tracking_session";

export async function POST(request: Request) {
  const limit = await checkRateLimitPersistent(`verify_otp:${getClientIp(request)}`);
  if (!limit.allowed) {
    return NextResponse.json({ ok: false, error: "Too many verification attempts. Please try again later." }, { status: 429 });
  }
  let body: { lead_number?: string; email?: string; code?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const leadNumber = (body.lead_number || "").trim().toUpperCase();
  const email = (body.email || "").trim().toLowerCase();
  const code = (body.code || "").trim();

  if (!leadNumber || !email || !code) {
    return NextResponse.json({ ok: false, error: "Reference ID, email, and code are required" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const otpHash = hashOtp(code);
    const rows = await sql`
      SELECT o.id AS otp_id, l.id AS lead_id, l.lead_number, l.email
      FROM enquiry_tracking_otps o
      JOIN leads l ON o.lead_id = l.id
      WHERE l.lead_number = ${leadNumber}
        AND o.email = ${email}
        AND o.otp_hash = ${otpHash}
        AND o.used_at IS NULL
        AND o.expires_at > NOW()
      ORDER BY o.created_at DESC
      LIMIT 1
    `;

    if (rows.length === 0) {
      return NextResponse.json({ ok: false, error: "Invalid or expired verification code" }, { status: 400 });
    }

    const row = rows[0] as { otp_id: string; lead_id: string; lead_number: string; email: string };
    await sql`UPDATE enquiry_tracking_otps SET used_at = NOW() WHERE id = ${row.otp_id}`;

    const [leads, events, nextActions] = await Promise.all([
      sql`
        SELECT lead_number, service, source, tracking_status, outcome, expected_response_date, created_at, updated_at
        FROM leads
        WHERE id = ${row.lead_id} AND archived = FALSE
        LIMIT 1
      `,
      sql`
        SELECT id, event_type, event_title, customer_description, previous_status, new_status, created_at
        FROM enquiry_tracking_events
        WHERE lead_id = ${row.lead_id} AND visibility = 'public'
        ORDER BY created_at DESC
      `,
      sql`
        SELECT id, action_title, customer_description, owner_type, due_date, customer_action_required, status
        FROM enquiry_tracking_next_actions
        WHERE lead_id = ${row.lead_id} AND status = 'open'
        ORDER BY created_at DESC
        LIMIT 1
      `,
    ]);

    const token = signSessionToken(
      {
        sid: `track:${row.lead_id}`,
        userId: row.lead_id,
        email: row.email,
        name: row.lead_number,
        role: "sales_executive",
        purpose: "tracking",
      },
      false,
      60 * 60 * 2 // 2 hours (matches cookie maxAge)
    );

    const response = NextResponse.json({
      ok: true,
      enquiry: leads[0] ?? null,
      timeline: events,
      nextAction: nextActions[0] ?? null,
    });
    response.cookies.set(TRACKING_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/api/tracking",
      maxAge: 60 * 60 * 2, // 2 hours
    });
    return response;
  } catch (err) {
    console.error("[api/tracking/verify-otp] error:", err);
    return NextResponse.json({ ok: false, error: "Verification failed" }, { status: 500 });
  }
}
