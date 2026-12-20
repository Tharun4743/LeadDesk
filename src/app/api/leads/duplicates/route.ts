import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

export async function GET() {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  try {
    const sql = getSql();
    const duplicates = await sql`
      SELECT
        l.id, l.lead_number, l.customer_name, l.email, l.phone,
        l.service, l.status, l.source, l.created_at
      FROM leads l
      WHERE l.archived = FALSE
        AND (
          l.email IN (
            SELECT email FROM leads WHERE archived = FALSE GROUP BY email HAVING COUNT(*) > 1
          )
          OR l.phone IN (
            SELECT phone FROM leads WHERE archived = FALSE GROUP BY phone HAVING COUNT(*) > 1
          )
        )
      ORDER BY l.email, l.created_at ASC
      LIMIT 100
    `;
    return NextResponse.json({ ok: true, duplicates });
  } catch (err) {
    console.error("[api/leads/duplicates] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to check duplicates" }, { status: 500 });
  }
}
