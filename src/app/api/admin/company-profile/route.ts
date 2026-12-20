import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";
import { getClientIp, recordAuditLog } from "@/lib/audit";

export async function GET() {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  try {
    const sql = getSql();
    const rows = await sql`SELECT * FROM company_settings WHERE id = 1 LIMIT 1`;
    return NextResponse.json({ ok: true, profile: rows[0] ?? null });
  } catch (err) {
    console.error("[api/admin/company-profile] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load company profile" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const updated = await sql`
      UPDATE company_settings
      SET business_name = COALESCE(${typeof body.business_name === "string" ? body.business_name.trim() : null}, business_name),
          legal_name = COALESCE(${typeof body.legal_name === "string" ? body.legal_name.trim() : null}, legal_name),
          website = COALESCE(${typeof body.website === "string" ? body.website.trim() : null}, website),
          business_email = COALESCE(${typeof body.business_email === "string" ? body.business_email.trim() : null}, business_email),
          phone = COALESCE(${typeof body.phone === "string" ? body.phone.trim() : null}, phone),
          default_currency = COALESCE(${typeof body.default_currency === "string" ? body.default_currency.trim() : null}, default_currency),
          default_timezone = COALESCE(${typeof body.default_timezone === "string" ? body.default_timezone.trim() : null}, default_timezone),
          updated_at = NOW()
      WHERE id = 1
      RETURNING *
    `;

    await recordAuditLog({
      userId: auth.user.userId,
      action: "COMPANY_PROFILE_UPDATED",
      entityType: "settings",
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true, profile: updated[0] });
  } catch (err) {
    console.error("[api/admin/company-profile] PATCH failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to update company profile" }, { status: 500 });
  }
}
