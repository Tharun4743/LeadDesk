import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { verifySessionToken } from "@/lib/auth";
import { checkRateLimitPersistent } from "@/lib/rateLimit";
import { getClientIp } from "@/lib/audit";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = await checkRateLimitPersistent(`track:${ip}`, 30);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many tracking requests. Please try again later." },
      { status: 429 }
    );
  }

  let body: { lead_number?: string; email?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const leadNumber = typeof body.lead_number === "string" ? body.lead_number.trim().toUpperCase() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

  if (!leadNumber && !email) {
    return NextResponse.json(
      { ok: false, error: "Please enter an Enquiry ID or registered email address." },
      { status: 400 }
    );
  }

  try {
    const sql = getSql();
    const leads = leadNumber
      ? await sql`
          SELECT id, lead_number, service, source, tracking_status, outcome, expected_response_date, created_at, updated_at
          FROM leads
          WHERE UPPER(lead_number) = ${leadNumber} AND archived = FALSE
          LIMIT 1
        `
      : await sql`
          SELECT id, lead_number, service, source, tracking_status, outcome, expected_response_date, created_at, updated_at
          FROM leads
          WHERE LOWER(email) = ${email} AND archived = FALSE
          ORDER BY created_at DESC
          LIMIT 1
        `;

    if (leads.length === 0) {
      return NextResponse.json(
        { ok: false, error: "No matching enquiry found. Please check your Enquiry ID or email." },
        { status: 404 }
      );
    }

    const lead = leads[0] as {
      id: string;
      lead_number: string;
      service: string;
      source: string;
      tracking_status: string;
      outcome: string | null;
      expected_response_date: string | null;
      created_at: string;
      updated_at: string;
    };

    const [events, nextActions] = await Promise.all([
      sql`
        SELECT id, event_type, event_title, customer_description, previous_status, new_status, created_at
        FROM enquiry_tracking_events
        WHERE lead_id = ${lead.id} AND visibility = 'public'
        ORDER BY created_at DESC
      `,
      sql`
        SELECT id, action_title, customer_description, owner_type, due_date, customer_action_required, status
        FROM enquiry_tracking_next_actions
        WHERE lead_id = ${lead.id} AND status = 'open'
        ORDER BY created_at DESC
        LIMIT 1
      `,
    ]);

    return NextResponse.json({
      ok: true,
      enquiry: {
        lead_number: lead.lead_number,
        service: lead.service,
        source: lead.source,
        tracking_status: lead.tracking_status,
        outcome: lead.outcome,
        expected_response_date: lead.expected_response_date,
        created_at: lead.created_at,
        updated_at: lead.updated_at,
      },
      timeline: events,
      nextAction: nextActions[0] ?? null,
    });
  } catch (err) {
    console.error("[api/tracking/status] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load tracking status" }, { status: 500 });
  }
}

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
