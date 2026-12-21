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
    const rows = await sql`SELECT * FROM tasks WHERE id = ${id} LIMIT 1`;
    if (rows.length === 0) {
      return NextResponse.json({ ok: false, error: "Task not found" }, { status: 404 });
    }
    const task = rows[0] as { assigned_to: string | null };
    if (auth.user.role === "sales_executive" && task.assigned_to !== auth.user.userId) {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }

    const activities = await sql`
      SELECT ta.*, u.name AS user_name
      FROM task_activities ta
      LEFT JOIN users u ON ta.user_id = u.id
      WHERE ta.task_id = ${id}
      ORDER BY ta.created_at DESC
    `;
    return NextResponse.json({ ok: true, task, activities });
  } catch (err) {
    console.error("[api/tasks/:id] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load task" }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAuth(["admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const rows = await sql`SELECT * FROM tasks WHERE id = ${id} LIMIT 1`;
    if (rows.length === 0) {
      return NextResponse.json({ ok: false, error: "Task not found" }, { status: 404 });
    }
    const existing = rows[0] as Record<string, unknown>;
    if (auth.user.role === "sales_executive" && existing.assigned_to !== auth.user.userId) {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }

    const ALLOWED_STATUSES = ["PENDING", "IN_PROGRESS", "COMPLETED", "CANCELLED"];
    const ALLOWED_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"];
    let nextStatus = existing.status;
    if (body.status !== undefined) {
      const s = String(body.status).toUpperCase();
      if (!ALLOWED_STATUSES.includes(s)) {
        return NextResponse.json({ ok: false, error: "Invalid task status" }, { status: 400 });
      }
      nextStatus = s;
    }
    let nextPriority = existing.priority;
    if (body.priority !== undefined) {
      const p = String(body.priority).toUpperCase();
      if (!ALLOWED_PRIORITIES.includes(p)) {
        return NextResponse.json({ ok: false, error: "Invalid task priority" }, { status: 400 });
      }
      nextPriority = p;
    }

    const updated = await sql`
      UPDATE tasks
      SET title = ${typeof body.title === "string" ? body.title.trim().slice(0, 160) : existing.title},
          status = ${nextStatus},
          priority = ${nextPriority},
          updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;
    return NextResponse.json({ ok: true, task: updated[0] });
  } catch (err) {
    console.error("[api/tasks/:id] PATCH failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to update task" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireAuth(["admin", "sales_manager"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const sql = getSql();
    await sql`UPDATE tasks SET archived = TRUE, updated_at = NOW() WHERE id = ${id}`;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/tasks/:id] DELETE failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to archive task" }, { status: 500 });
  }
}
