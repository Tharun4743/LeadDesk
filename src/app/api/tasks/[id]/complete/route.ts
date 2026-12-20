import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: Request, context: RouteContext) {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const sql = getSql();
    const updated = await sql`
      UPDATE tasks
      SET status = 'completed',
          completed_at = NOW(),
          completed_by = ${auth.user.userId},
          updated_at = NOW()
      WHERE id = ${id}
        AND (${auth.user.role !== "sales_executive"} OR assigned_to = ${auth.user.userId})
      RETURNING *
    `;
    if (updated.length === 0) {
      return NextResponse.json({ ok: false, error: "Task not found or forbidden" }, { status: 404 });
    }

    await sql`
      INSERT INTO task_activities (task_id, user_id, activity_type, description)
      VALUES (${id}, ${auth.user.userId}, 'TASK_COMPLETED', 'Task marked as completed')
    `;
    await sql`
      UPDATE reminder_schedules SET status = 'cancelled'
      WHERE entity_type = 'task' AND entity_id = ${id} AND status = 'pending'
    `;

    return NextResponse.json({ ok: true, task: updated[0] });
  } catch (err) {
    console.error("[api/tasks/:id/complete] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to complete task" }, { status: 500 });
  }
}
