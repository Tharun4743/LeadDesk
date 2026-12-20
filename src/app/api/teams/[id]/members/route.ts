import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager"]);
  if (!auth.ok) return auth.response;

  const { id: teamId } = await context.params;
  let body: { userId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.userId) {
    return NextResponse.json({ ok: false, error: "userId is required" }, { status: 400 });
  }

  try {
    const sql = getSql();
    await sql`
      INSERT INTO team_members (team_id, user_id)
      VALUES (${teamId}, ${body.userId})
      ON CONFLICT DO NOTHING
    `;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/teams/:id/members] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to add team member" }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager"]);
  if (!auth.ok) return auth.response;

  const { id: teamId } = await context.params;
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get("userId");
  if (!userId) {
    return NextResponse.json({ ok: false, error: "userId is required" }, { status: 400 });
  }

  try {
    const sql = getSql();
    await sql`DELETE FROM team_members WHERE team_id = ${teamId} AND user_id = ${userId}`;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/teams/:id/members] DELETE failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to remove team member" }, { status: 500 });
  }
}
