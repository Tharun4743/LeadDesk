import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let body: { due_at?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.due_at || Number.isNaN(new Date(body.due_at).getTime())) {
    return NextResponse.json({ ok: false, error: "Valid due_at is required" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const updated = await sql`
      UPDATE tasks
      SET due_at = ${new Date(body.due_at).toISOString()}, updated_at = NOW()
      WHERE id = ${id}
        AND (${auth.user.role !== "sales_executive"} OR assigned_to = ${auth.user.userId})
      RETURNING *
    `;
    if (updated.length === 0) {
      return NextResponse.json({ ok: false, error: "Task not found or forbidden" }, { status: 404 });
    }

    await sql`
      INSERT INTO task_activities (task_id, user_id, activity_type, description)
      VALUES (${id}, ${auth.user.userId}, 'TASK_RESCHEDULED', ${`Rescheduled to ${body.due_at}`})
    `;
    return NextResponse.json({ ok: true, task: updated[0] });
  } catch (err) {
    console.error("[api/tasks/:id/reschedule] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to reschedule task" }, { status: 500 });
  }
}
