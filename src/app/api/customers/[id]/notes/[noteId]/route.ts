import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

type RouteContext = { params: Promise<{ id: string; noteId: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAuth(["admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { id, noteId } = await context.params;
  let body: { content?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const content = (body.content || "").trim().slice(0, 3000);
  if (!content) {
    return NextResponse.json({ ok: false, error: "Note content is required" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const updated = await sql`
      UPDATE customer_notes
      SET content = ${content}, updated_at = NOW()
      WHERE id = ${noteId} AND customer_id = ${id}
        AND (${auth.user.role !== "sales_executive"} OR user_id = ${auth.user.userId})
      RETURNING *
    `;
    if (updated.length === 0) {
      return NextResponse.json({ ok: false, error: "Note not found or forbidden" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, note: updated[0] });
  } catch (err) {
    console.error("[api/customers/:id/notes/:noteId] PATCH failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to update note" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireAuth(["admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { id, noteId } = await context.params;
  try {
    const sql = getSql();
    const deleted = await sql`
      DELETE FROM customer_notes
      WHERE id = ${noteId} AND customer_id = ${id}
        AND (${auth.user.role !== "sales_executive"} OR user_id = ${auth.user.userId})
      RETURNING id
    `;
    if (deleted.length === 0) {
      return NextResponse.json({ ok: false, error: "Note not found or forbidden" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/customers/:id/notes/:noteId] DELETE failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to delete note" }, { status: 500 });
  }
}
