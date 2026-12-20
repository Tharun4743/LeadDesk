import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let body: { stageIds?: string[] };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const stageIds = Array.isArray(body.stageIds) ? body.stageIds : [];
  try {
    const sql = getSql();
    for (let i = 0; i < stageIds.length; i++) {
      await sql`
        UPDATE pipeline_stages SET position = ${i + 1}
        WHERE id = ${stageIds[i]} AND pipeline_id = ${id}
      `;
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/pipelines/:id/reorder-stages] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to reorder stages" }, { status: 500 });
  }
}
