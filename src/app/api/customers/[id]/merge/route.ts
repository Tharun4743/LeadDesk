import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";
import { getClientIp, recordAuditLog } from "@/lib/audit";

type RouteContext = { params: Promise<{ id: string }> };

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
    await sql`UPDATE customer_notes SET customer_id = ${primaryId} WHERE customer_id = ${duplicateId}`;
    await sql`UPDATE leads SET converted_customer_id = ${primaryId} WHERE converted_customer_id = ${duplicateId}`;
    await sql`
      INSERT INTO customer_tag_assignments (customer_id, tag_id)
      SELECT ${primaryId}, tag_id FROM customer_tag_assignments WHERE customer_id = ${duplicateId}
      ON CONFLICT DO NOTHING
    `;
    await sql`
      UPDATE customers SET archived = TRUE, archived_at = NOW(), updated_at = NOW()
      WHERE id = ${duplicateId}
    `;
    await sql`
      INSERT INTO customer_merge_history (primary_customer_id, merged_customer_id, merged_by)
      VALUES (${primaryId}, ${duplicateId}, ${auth.user.userId})
    `;

    await recordAuditLog({
      userId: auth.user.userId,
      action: "CUSTOMER_MERGED",
      entityType: "customer",
      entityId: primaryId,
      metadata: { duplicateId },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/customers/:id/merge] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to merge customers" }, { status: 500 });
  }
}
