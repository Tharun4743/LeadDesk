import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";
import { LEAD_PRIORITIES, LEAD_STATUSES } from "@/lib/constants";
import { enqueueAndDeliverQualifiedWebhook } from "@/lib/webhookOutbox";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const auth = await requireAuth(["super_admin", "admin", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const sql = getSql();
    const leads = await sql`
      SELECT l.*, u.name AS assigned_to_name, u.email AS assigned_to_email
      FROM leads l
      LEFT JOIN users u ON l.assigned_to = u.id
      WHERE l.id = ${id}
      LIMIT 1
    `;

    if (leads.length === 0) {
      return NextResponse.json({ ok: false, error: "Lead not found" }, { status: 404 });
    }

    const lead = leads[0] as { assigned_to: string | null };
    if (auth.user.role === "sales_executive" && lead.assigned_to !== auth.user.userId) {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }

    const [activities, followUps, notifications] = await Promise.all([
      sql`
        SELECT a.*, u.name AS user_name
        FROM activities a
        LEFT JOIN users u ON a.user_id = u.id
        WHERE a.lead_id = ${id}
        ORDER BY a.created_at DESC
      `,
      sql`
        SELECT f.*, u.name AS assigned_to_name
        FROM follow_ups f
        LEFT JOIN users u ON f.assigned_to = u.id
        WHERE f.lead_id = ${id}
        ORDER BY f.scheduled_at ASC
      `,
      sql`
        SELECT * FROM notification_logs
        WHERE lead_id = ${id}
        ORDER BY sent_at DESC
      `,
    ]);

    return NextResponse.json({
      ok: true,
      lead,
      activities,
      followUps,
      notifications,
    });
  } catch (err) {
    console.error("[api/leads/:id] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load lead" }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAuth(["super_admin", "admin", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let body: { status?: string; priority?: string; note?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const existingRows = await sql`SELECT * FROM leads WHERE id = ${id} LIMIT 1`;
    if (existingRows.length === 0) {
      return NextResponse.json({ ok: false, error: "Lead not found" }, { status: 404 });
    }
    const existing = existingRows[0] as {
      status: string;
      priority: string;
      assigned_to: string | null;
    };

    if (auth.user.role === "sales_executive" && existing.assigned_to !== auth.user.userId) {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }

    const newStatus =
      body.status && (LEAD_STATUSES as readonly string[]).includes(body.status)
        ? body.status
        : existing.status;
    const newPriority =
      body.priority && (LEAD_PRIORITIES as readonly string[]).includes(body.priority)
        ? body.priority
        : existing.priority;

    const updated = await sql`
      UPDATE leads
      SET status = ${newStatus},
          priority = ${newPriority},
          updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;

    if (newStatus !== existing.status) {
      await sql`
        INSERT INTO activities (lead_id, user_id, activity_type, description)
        VALUES (${id}, ${auth.user.userId}, 'STATUS_CHANGED', ${`Status changed from ${existing.status} to ${newStatus}`})
      `;

      if (newStatus === "QUALIFIED") {
        void enqueueAndDeliverQualifiedWebhook(updated[0] as Record<string, unknown>);
      }
    }

    if (newPriority !== existing.priority) {
      await sql`
        INSERT INTO activities (lead_id, user_id, activity_type, description)
        VALUES (${id}, ${auth.user.userId}, 'PRIORITY_CHANGED', ${`Priority changed from ${existing.priority} to ${newPriority}`})
      `;
    }

    if (typeof body.note === "string" && body.note.trim()) {
      await sql`
        INSERT INTO activities (lead_id, user_id, activity_type, description)
        VALUES (${id}, ${auth.user.userId}, 'NOTE_ADDED', ${body.note.trim().slice(0, 2000)})
      `;
    }

    return NextResponse.json({ ok: true, lead: updated[0] });
  } catch (err) {
    console.error("[api/leads/:id] PATCH failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to update lead" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const sql = getSql();
    const updated = await sql`
      UPDATE leads
      SET archived = TRUE, updated_at = NOW()
      WHERE id = ${id}
      RETURNING id
    `;
    if (updated.length === 0) {
      return NextResponse.json({ ok: false, error: "Lead not found" }, { status: 404 });
    }

    await sql`
      INSERT INTO activities (lead_id, user_id, activity_type, description)
      VALUES (${id}, ${auth.user.userId}, 'LEAD_ARCHIVED', 'Lead archived')
    `;

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/leads/:id] DELETE failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to archive lead" }, { status: 500 });
  }
}
