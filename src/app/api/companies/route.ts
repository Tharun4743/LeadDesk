import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";
import { getClientIp, recordAuditLog } from "@/lib/audit";

export async function GET(request: Request) {
  const auth = await requireAuth(["admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();
  const archived = searchParams.get("archived") === "true";
  const searchPattern = q ? `%${q}%` : null;

  try {
    const sql = getSql();
    const companies = await sql`
      SELECT comp.*,
        (SELECT COUNT(*)::int FROM customers c WHERE c.company_id = comp.id AND c.archived = FALSE) AS contact_count
      FROM companies comp
      WHERE comp.archived = ${archived}
        AND (${searchPattern === null} OR (
          comp.name ILIKE ${searchPattern}
          OR comp.industry ILIKE ${searchPattern}
          OR comp.business_email ILIKE ${searchPattern}
          OR comp.website ILIKE ${searchPattern}
        ))
      ORDER BY comp.created_at DESC
      LIMIT 100
    `;
    return NextResponse.json({ ok: true, companies });
  } catch (err) {
    console.error("[api/companies] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load companies" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth(["admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const name = String(body.name || "").trim().slice(0, 160);
  if (name.length < 2) {
    return NextResponse.json({ ok: false, error: "Company name is required" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const inserted = await sql`
      INSERT INTO companies (
        name, website, industry, company_size, business_email, business_phone, city, country, assigned_to
      )
      VALUES (
        ${name},
        ${String(body.website || "").trim().slice(0, 255)},
        ${String(body.industry || "").trim().slice(0, 120)},
        ${String(body.company_size || "").trim().slice(0, 60)},
        ${String(body.business_email || "").trim().toLowerCase().slice(0, 255)},
        ${String(body.business_phone || "").trim().slice(0, 40)},
        ${String(body.city || "").trim().slice(0, 80)},
        ${String(body.country || "").trim().slice(0, 80)},
        ${auth.user.userId}
      )
      RETURNING *
    `;

    await recordAuditLog({
      userId: auth.user.userId,
      action: "COMPANY_CREATED",
      entityType: "company",
      entityId: String(inserted[0].id),
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true, company: inserted[0] }, { status: 201 });
  } catch (err) {
    console.error("[api/companies] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to create company" }, { status: 500 });
  }
}
