import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

export async function GET(request: Request) {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const leadId = searchParams.get("lead_id") || "";
  const customerId = searchParams.get("customer_id") || "";
  const dealId = searchParams.get("deal_id") || "";

  try {
    const sql = getSql();
    const logs = await sql`
      SELECT cl.*, u.name AS sender_name
      FROM communication_logs cl
      LEFT JOIN users u ON cl.sender_user_id = u.id
      WHERE (${leadId === ""} OR cl.lead_id::text = ${leadId})
        AND (${customerId === ""} OR cl.customer_id::text = ${customerId})
        AND (${dealId === ""} OR cl.deal_id::text = ${dealId})
      ORDER BY cl.created_at DESC
      LIMIT 100
    `;
    return NextResponse.json({ ok: true, communications: logs });
  } catch (err) {
    console.error("[api/communications] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load communications" }, { status: 500 });
  }
}
