import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

export async function GET(request: Request) {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from") || "1970-01-01T00:00:00Z";
  const to = searchParams.get("to") || "2999-12-31T23:59:59Z";
  const isSalesExec = auth.user.role === "sales_executive";

  try {
    const sql = getSql();
    const events = await sql`
      SELECT ce.*, u.name AS user_name
      FROM calendar_events ce
      LEFT JOIN users u ON ce.user_id = u.id
      WHERE ce.start_at >= ${from}::timestamptz
        AND ce.end_at <= ${to}::timestamptz
        AND (${!isSalesExec} OR ce.user_id = ${auth.user.userId})
      ORDER BY ce.start_at ASC
      LIMIT 200
    `;
    return NextResponse.json({ ok: true, events });
  } catch (err) {
    console.error("[api/calendar/events] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load calendar events" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  let body: {
    title?: string;
    event_type?: string;
    start_at?: string;
    end_at?: string;
    notes?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const title = (body.title || "").trim().slice(0, 160);
  const start = body.start_at ? new Date(body.start_at) : null;
  const end = body.end_at ? new Date(body.end_at) : null;

  if (!title || !start || !end || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    return NextResponse.json(
      { ok: false, error: "Valid title, start_at, and end_at (end > start) are required" },
      { status: 400 }
    );
  }

  try {
    const sql = getSql();
    const inserted = await sql`
      INSERT INTO calendar_events (title, event_type, start_at, end_at, user_id, notes)
      VALUES (${title}, ${(body.event_type || "meeting").slice(0, 32)}, ${start.toISOString()}, ${end.toISOString()}, ${auth.user.userId}, ${(body.notes || "").trim()})
      RETURNING *
    `;
    return NextResponse.json({ ok: true, event: inserted[0] }, { status: 201 });
  } catch (err) {
    console.error("[api/calendar/events] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to create event" }, { status: 500 });
  }
}
