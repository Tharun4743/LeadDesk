import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";
import { validateEnquiryInput } from "@/lib/validation";
import { getClientIp, recordAuditLog } from "@/lib/audit";

export async function POST(request: Request) {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  let body: { rows?: Array<Record<string, unknown>> };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const rows = Array.isArray(body.rows) ? body.rows.slice(0, 500) : [];
  if (rows.length === 0) {
    return NextResponse.json({ ok: false, error: "No rows to import" }, { status: 400 });
  }

  const sql = getSql();
  let imported = 0;
  let failed = 0;

  for (const raw of rows) {
    const res = validateEnquiryInput(raw);
    if (!res.valid || !res.value) {
      failed++;
      continue;
    }

    try {
      const inserted = await sql`
        INSERT INTO leads (
          customer_name, email, phone, company, service, budget, message, source, status, priority, created_by
        )
        VALUES (
          ${res.value.customer_name},
          ${res.value.email},
          ${res.value.phone},
          ${res.value.company},
          ${res.value.service},
          ${res.value.budget},
          ${res.value.message},
          ${res.value.source || "CSV Import"},
          'NEW',
          'MEDIUM',
          ${auth.user.userId}
        )
        RETURNING id
      `;
      await sql`
        INSERT INTO activities (lead_id, user_id, activity_type, description)
        VALUES (${inserted[0].id}, ${auth.user.userId}, 'LEAD_IMPORTED', 'Lead imported via CSV')
      `;
      imported++;
    } catch {
      failed++;
    }
  }

  await recordAuditLog({
    userId: auth.user.userId,
    action: "CSV_IMPORT",
    entityType: "lead",
    metadata: { imported, failed },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ ok: true, imported, failed });
}
