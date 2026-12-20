import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

export async function GET(request: Request) {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const status = (searchParams.get("status") || "").trim();
  const priority = (searchParams.get("priority") || "").trim();
  const overdueOnly = searchParams.get("overdue") === "true";
  const isSalesExec = auth.user.role === "sales_executive";

  try {
    const sql = getSql();
    const tasks = await sql`
      SELECT t.*,
             u.name AS assigned_to_name,
             (t.due_at IS NOT NULL AND t.due_at < NOW() AND t.status IN ('pending', 'in_progress')) AS is_overdue
      FROM tasks t
      LEFT JOIN users u ON t.assigned_to = u.id
      WHERE t.archived = FALSE
        AND (${!isSalesExec} OR t.assigned_to = ${auth.user.userId})
        AND (${status === ""} OR t.status = ${status})
        AND (${priority === ""} OR t.priority = ${priority})
        AND (${!overdueOnly} OR (t.due_at < NOW() AND t.status IN ('pending', 'in_progress')))
      ORDER BY t.due_at ASC NULLS LAST, t.created_at DESC
      LIMIT 200
    `;
    return NextResponse.json({ ok: true, tasks });
  } catch (err) {
    console.error("[api/tasks] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load tasks" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const title = String(body.title || "").trim().slice(0, 160);
  if (title.length < 2) {
    return NextResponse.json({ ok: false, error: "Task title is required" }, { status: 400 });
  }

  const priority = ["LOW", "MEDIUM", "HIGH", "URGENT"].includes(String(body.priority))
    ? String(body.priority)
    : "MEDIUM";

  try {
    const sql = getSql();
    const inserted = await sql`
      INSERT INTO tasks (
        title, description, task_type, priority, assigned_to, created_by,
        lead_id, customer_id, company_id, deal_id, due_at
      )
      VALUES (
        ${title},
        ${String(body.description || "").trim().slice(0, 3000)},
        ${String(body.task_type || "general").slice(0, 40)},
        ${priority},
        ${typeof body.assigned_to === "string" && body.assigned_to ? body.assigned_to : auth.user.userId},
        ${auth.user.userId},
        ${typeof body.lead_id === "string" && body.lead_id ? body.lead_id : null},
        ${typeof body.customer_id === "string" && body.customer_id ? body.customer_id : null},
        ${typeof body.company_id === "string" && body.company_id ? body.company_id : null},
        ${typeof body.deal_id === "string" && body.deal_id ? body.deal_id : null},
        ${typeof body.due_at === "string" && body.due_at ? body.due_at : null}
      )
      RETURNING *
    `;

    const taskId = String(inserted[0].id);
    await sql`
      INSERT INTO task_activities (task_id, user_id, activity_type, description)
      VALUES (${taskId}, ${auth.user.userId}, 'TASK_CREATED', ${`Task "${title}" created`})
    `;

    return NextResponse.json({ ok: true, task: inserted[0] }, { status: 201 });
  } catch (err) {
    console.error("[api/tasks] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to create task" }, { status: 500 });
  }
}
