import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const auth = await requireAuth(["admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const sql = getSql();
    const activities = await sql`
      SELECT da.*, u.name AS user_name
      FROM deal_activities da
      LEFT JOIN users u ON da.user_id = u.id
      WHERE da.deal_id = ${id}
      ORDER BY da.created_at DESC
    `;
    return NextResponse.json({ ok: true, activities });
  } catch (err) {
    console.error("[api/deals/:id/activities] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load activities" }, { status: 500 });
  }
}

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireAuth(["admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let body: { activity_type?: string; description?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const activityType = (body.activity_type || "NOTE").trim().slice(0, 48);
  const description = (body.description || "").trim().slice(0, 2000);
  if (!description) {
    return NextResponse.json({ ok: false, error: "Description is required" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const inserted = await sql`
      INSERT INTO deal_activities (deal_id, user_id, activity_type, description)
      VALUES (${id}, ${auth.user.userId}, ${activityType}, ${description})
      RETURNING *
    `;
    return NextResponse.json({ ok: true, activity: inserted[0] }, { status: 201 });
  } catch (err) {
    console.error("[api/deals/:id/activities] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to add activity" }, { status: 500 });
  }
}
