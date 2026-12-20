import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

export async function GET() {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  try {
    const sql = getSql();
    const logs = await sql`
      SELECT nl.*, l.lead_number, l.customer_name
      FROM notification_logs nl
      LEFT JOIN leads l ON nl.lead_id = l.id
      ORDER BY nl.sent_at DESC
      LIMIT 100
    `;
    return NextResponse.json({ ok: true, logs });
  } catch (err) {
    console.error("[api/notifications/logs] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load notification logs" }, { status: 500 });
  }
}
