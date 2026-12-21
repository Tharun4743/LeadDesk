import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";
import { POST as createEnquiry } from "@/app/api/enquiries/route";

export async function POST(request: Request) {
  return createEnquiry(request);
}

/**
 * GET /api/leads — Retrieve leads with backend search, filtering, sorting, and pagination.
 * Sales executives only see leads assigned to them (unless admin/super_admin).
 */
export async function GET(request: Request) {
  const auth = await requireAuth(["admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();
  const status = (searchParams.get("status") || "").trim();
  const priority = (searchParams.get("priority") || "").trim();
  const service = (searchParams.get("service") || "").trim();
  const assignedTo = (searchParams.get("assigned_to") || "").trim();
  const dateFrom = (searchParams.get("from") || "").trim();
  const dateTo = (searchParams.get("to") || "").trim();
  const archived = searchParams.get("archived") === "true";
  const sort = searchParams.get("sort") === "oldest" ? "ASC" : "DESC";

  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "20", 10) || 20));
  const offset = (page - 1) * limit;

  try {
    const sql = getSql();
    const isSalesExec = auth.user.role === "sales_executive";
    const searchPattern = q ? `%${q}%` : null;

    const rows = await sql`
      SELECT
        l.*,
        u.name AS assigned_to_name,
        u.email AS assigned_to_email
      FROM leads l
      LEFT JOIN users u ON l.assigned_to = u.id
      WHERE l.archived = ${archived}
        AND (${!isSalesExec} OR l.assigned_to = ${auth.user.userId})
        AND (${searchPattern === null} OR (
          l.customer_name ILIKE ${searchPattern}
          OR l.email ILIKE ${searchPattern}
          OR l.phone ILIKE ${searchPattern}
          OR l.lead_number ILIKE ${searchPattern}
        ))
        AND (${status === ""} OR l.status = ${status})
        AND (${priority === ""} OR l.priority = ${priority})
        AND (${service === ""} OR l.service = ${service})
        AND (${assignedTo === ""} OR l.assigned_to::text = ${assignedTo})
        AND (${dateFrom === ""} OR l.created_at >= ${dateFrom || "1970-01-01"}::timestamptz)
        AND (${dateTo === ""} OR l.created_at <= ${dateTo || "2999-12-31"}::timestamptz)
      ORDER BY
        CASE WHEN ${sort} = 'ASC' THEN l.created_at END ASC,
        CASE WHEN ${sort} = 'DESC' THEN l.created_at END DESC
      LIMIT ${limit} OFFSET ${offset}
    `;

    const countRows = await sql`
      SELECT COUNT(*)::int AS total
      FROM leads l
      WHERE l.archived = ${archived}
        AND (${!isSalesExec} OR l.assigned_to = ${auth.user.userId})
        AND (${searchPattern === null} OR (
          l.customer_name ILIKE ${searchPattern}
          OR l.email ILIKE ${searchPattern}
          OR l.phone ILIKE ${searchPattern}
          OR l.lead_number ILIKE ${searchPattern}
        ))
        AND (${status === ""} OR l.status = ${status})
        AND (${priority === ""} OR l.priority = ${priority})
        AND (${service === ""} OR l.service = ${service})
        AND (${assignedTo === ""} OR l.assigned_to::text = ${assignedTo})
        AND (${dateFrom === ""} OR l.created_at >= ${dateFrom || "1970-01-01"}::timestamptz)
        AND (${dateTo === ""} OR l.created_at <= ${dateTo || "2999-12-31"}::timestamptz)
    `;

    const total = countRows[0]?.total ?? 0;

    return NextResponse.json({
      ok: true,
      leads: rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    console.error("[api/leads] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to fetch leads" }, { status: 500 });
  }
}
