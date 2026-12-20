import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

export async function GET() {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager"]);
  if (!auth.ok) return auth.response;

  try {
    const sql = getSql();
    const teams = await sql`
      SELECT t.*, u.name AS manager_name,
        (SELECT COUNT(*)::int FROM team_members tm WHERE tm.team_id = t.id) AS member_count
      FROM teams t
      LEFT JOIN users u ON t.manager_id = u.id
      WHERE t.archived = FALSE
      ORDER BY t.created_at ASC
    `;
    return NextResponse.json({ ok: true, teams });
  } catch (err) {
    console.error("[api/teams] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load teams" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  let body: { name?: string; description?: string; manager_id?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const name = (body.name || "").trim().slice(0, 120);
  if (name.length < 2) {
    return NextResponse.json({ ok: false, error: "Team name is required" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const inserted = await sql`
      INSERT INTO teams (name, description, manager_id)
      VALUES (${name}, ${(body.description || "").trim()}, ${body.manager_id || null})
      RETURNING *
    `;
    return NextResponse.json({ ok: true, team: inserted[0] }, { status: 201 });
  } catch (err) {
    console.error("[api/teams] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to create team" }, { status: 400 });
  }
}
