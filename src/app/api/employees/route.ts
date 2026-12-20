import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

export async function GET(request: Request) {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager"]);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();
  const searchPattern = q ? `%${q}%` : null;

  try {
    const sql = getSql();
    const employees = await sql`
      SELECT u.id, u.name, u.email, u.phone, u.role, u.account_status, u.is_active, u.last_login_at, u.created_at,
        (SELECT COUNT(*)::int FROM leads l WHERE l.assigned_to = u.id AND l.archived = FALSE) AS active_leads,
        (SELECT COUNT(*)::int FROM deals d WHERE d.owner_id = u.id AND d.archived = FALSE AND d.status = 'open') AS open_deals
      FROM users u
      WHERE (${searchPattern === null} OR u.name ILIKE ${searchPattern} OR u.email ILIKE ${searchPattern})
      ORDER BY u.created_at ASC
    `;
    return NextResponse.json({ ok: true, employees });
  } catch (err) {
    console.error("[api/employees] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load employees" }, { status: 500 });
  }
}
