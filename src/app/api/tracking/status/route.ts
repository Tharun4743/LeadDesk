import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { verifySessionToken } from "@/lib/auth";

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set("leaddesk_tracking_session", "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/api/tracking",
    maxAge: 0,
  });
  return res;
}

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get("leaddesk_tracking_session")?.value;
  const payload = verifySessionToken(token);

  if (!payload || payload.purpose !== "tracking" || !payload.sid.startsWith("track:")) {
    return NextResponse.json({ ok: false, error: "Tracking verification required" }, { status: 401 });
  }

  const leadId = payload.userId;
  try {
    const sql = getSql();
    const [leads, events, nextActions] = await Promise.all([
      sql`
        SELECT lead_number, service, source, tracking_status, outcome, expected_response_date, created_at, updated_at
        FROM leads
        WHERE id = ${leadId} AND archived = FALSE
        LIMIT 1
      `,
      sql`
        SELECT id, event_type, event_title, customer_description, previous_status, new_status, created_at
        FROM enquiry_tracking_events
        WHERE lead_id = ${leadId} AND visibility = 'public'
        ORDER BY created_at DESC
      `,
      sql`
        SELECT id, action_title, customer_description, owner_type, due_date, customer_action_required, status
        FROM enquiry_tracking_next_actions
        WHERE lead_id = ${leadId} AND status = 'open'
        ORDER BY created_at DESC
        LIMIT 1
      `,
    ]);

    if (leads.length === 0) {
      return NextResponse.json({ ok: false, error: "Enquiry not found" }, { status: 404 });
    }

    return NextResponse.json({
      ok: true,
      enquiry: leads[0],
      timeline: events,
      nextAction: nextActions[0] ?? null,
    });
  } catch (err) {
    console.error("[api/tracking/status] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load tracking status" }, { status: 500 });
  }
}
