import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";
import { getClientIp, recordAuditLog } from "@/lib/audit";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * POST /api/leads/:id/merge
 * Merges `duplicateId` into primary lead `:id`, preserving activities and follow-ups.
 */
export async function POST(request: Request, context: RouteContext) {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  const { id: primaryId } = await context.params;
  let body: { duplicateId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const duplicateId = body.duplicateId;
  if (!duplicateId || duplicateId === primaryId) {
    return NextResponse.json({ ok: false, error: "Valid duplicateId is required" }, { status: 400 });
  }

  try {
    const sql = getSql();
    await sql`UPDATE activities SET lead_id = ${primaryId} WHERE lead_id = ${duplicateId}`;
    await sql`UPDATE follow_ups SET lead_id = ${primaryId} WHERE lead_id = ${duplicateId}`;
    await sql`
      UPDATE leads
      SET archived = TRUE, archived_at = NOW(), updated_at = NOW()
      WHERE id = ${duplicateId}
    `;

    await sql`
      INSERT INTO activities (lead_id, user_id, activity_type, description)
      VALUES (${primaryId}, ${auth.user.userId}, 'LEAD_MERGED', ${`Merged duplicate lead ${duplicateId} into this lead`})
    `;

    await recordAuditLog({
      userId: auth.user.userId,
      action: "LEAD_MERGED",
      entityType: "lead",
      entityId: primaryId,
      metadata: { duplicateId },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/leads/:id/merge] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to merge leads" }, { status: 500 });
  }
}
