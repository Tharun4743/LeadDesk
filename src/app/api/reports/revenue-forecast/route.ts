import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

export async function GET() {
  const auth = await requireAuth(["admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const isSalesExec = auth.user.role === "sales_executive";
  try {
    const sql = getSql();
    const [totals, byStage, byOwner] = await Promise.all([
      sql`
        SELECT
          COALESCE(SUM(CASE WHEN status = 'open' THEN amount ELSE 0 END), 0)::float AS open_pipeline_value,
          COALESCE(SUM(CASE WHEN status = 'open' THEN expected_revenue ELSE 0 END), 0)::float AS weighted_pipeline_value,
          COALESCE(SUM(CASE WHEN status = 'won' THEN amount ELSE 0 END), 0)::float AS won_revenue,
          COALESCE(SUM(CASE WHEN status = 'lost' THEN amount ELSE 0 END), 0)::float AS lost_value,
          COUNT(*) FILTER (WHERE status = 'won')::int AS won_count,
          COUNT(*) FILTER (WHERE status = 'lost')::int AS lost_count,
          COUNT(*) FILTER (WHERE status = 'open')::int AS open_count
        FROM deals
        WHERE archived = FALSE
          AND (${!isSalesExec} OR owner_id = ${auth.user.userId})
      `,
      sql`
        SELECT ps.name AS stage_name,
               COUNT(d.id)::int AS deal_count,
               COALESCE(SUM(d.amount), 0)::float AS total_amount,
               COALESCE(SUM(d.expected_revenue), 0)::float AS weighted_amount
        FROM pipeline_stages ps
        LEFT JOIN deals d ON d.stage_id = ps.id AND d.archived = FALSE AND d.status = 'open'
          AND (${!isSalesExec} OR d.owner_id = ${auth.user.userId})
        WHERE ps.is_active = TRUE
        GROUP BY ps.id, ps.name, ps.position
        ORDER BY ps.position ASC
      `,
      sql`
        SELECT u.name AS owner_name,
               COUNT(d.id)::int AS deal_count,
               COALESCE(SUM(CASE WHEN d.status = 'won' THEN d.amount ELSE 0 END), 0)::float AS won_revenue,
               COALESCE(SUM(CASE WHEN d.status = 'open' THEN d.expected_revenue ELSE 0 END), 0)::float AS weighted_pipeline
        FROM users u
        LEFT JOIN deals d ON d.owner_id = u.id AND d.archived = FALSE
        GROUP BY u.id, u.name
        ORDER BY won_revenue DESC
      `,
    ]);

    const t = totals[0] as {
      open_pipeline_value: number;
      weighted_pipeline_value: number;
      won_revenue: number;
      lost_value: number;
      won_count: number;
      lost_count: number;
      open_count: number;
    };
    const closedCount = t.won_count + t.lost_count;
    const winRate = closedCount > 0 ? Number(((t.won_count / closedCount) * 100).toFixed(1)) : 0;

    return NextResponse.json({
      ok: true,
      summary: { ...t, win_rate: winRate },
      byStage,
      byOwner,
    });
  } catch (err) {
    console.error("[api/reports/revenue-forecast] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load revenue forecast" }, { status: 500 });
  }
}
