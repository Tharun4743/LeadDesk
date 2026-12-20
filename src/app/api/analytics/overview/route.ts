import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

export async function GET(request: Request) {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from") || "1970-01-01T00:00:00Z";
  const to = searchParams.get("to") || "2999-12-31T23:59:59Z";
  const isSalesExec = auth.user.role === "sales_executive";

  try {
    const sql = getSql();
    const [leadStats, customerStats, dealStats, taskStats] = await Promise.all([
      sql`
        SELECT
          COUNT(*)::int AS total_leads,
          COUNT(*) FILTER (WHERE status = 'NEW')::int AS new_leads,
          COUNT(*) FILTER (WHERE status = 'QUALIFIED')::int AS qualified_leads,
          COUNT(*) FILTER (WHERE status = 'CONVERTED')::int AS converted_leads
        FROM leads
        WHERE archived = FALSE
          AND created_at >= ${from}::timestamptz AND created_at <= ${to}::timestamptz
          AND (${!isSalesExec} OR assigned_to = ${auth.user.userId})
      `,
      sql`
        SELECT
          COUNT(*)::int AS total_customers,
          COUNT(*) FILTER (WHERE customer_type = 'individual')::int AS individual_customers,
          COUNT(*) FILTER (WHERE customer_type = 'business')::int AS business_customers
        FROM customers
        WHERE archived = FALSE
          AND created_at >= ${from}::timestamptz AND created_at <= ${to}::timestamptz
          AND (${!isSalesExec} OR assigned_to = ${auth.user.userId})
      `,
      sql`
        SELECT
          COUNT(*) FILTER (WHERE status = 'open')::int AS open_deals,
          COUNT(*) FILTER (WHERE status = 'won')::int AS won_deals,
          COUNT(*) FILTER (WHERE status = 'lost')::int AS lost_deals,
          COALESCE(SUM(CASE WHEN status = 'won' THEN amount ELSE 0 END), 0)::float AS actual_won_revenue,
          COALESCE(SUM(CASE WHEN status = 'open' THEN expected_revenue ELSE 0 END), 0)::float AS weighted_open_pipeline
        FROM deals
        WHERE archived = FALSE
          AND created_at >= ${from}::timestamptz AND created_at <= ${to}::timestamptz
          AND (${!isSalesExec} OR owner_id = ${auth.user.userId})
      `,
      sql`
        SELECT
          COUNT(*) FILTER (WHERE status IN ('pending', 'in_progress') AND due_at < NOW())::int AS overdue_tasks,
          COUNT(*) FILTER (WHERE status = 'completed')::int AS completed_tasks
        FROM tasks
        WHERE archived = FALSE
          AND (${!isSalesExec} OR assigned_to = ${auth.user.userId})
      `,
    ]);

    const l = leadStats[0] as { total_leads: number; converted_leads: number };
    const d = dealStats[0] as { won_deals: number; lost_deals: number };
    const leadConversionRate = l.total_leads > 0 ? Number(((l.converted_leads / l.total_leads) * 100).toFixed(1)) : 0;
    const closedDeals = d.won_deals + d.lost_deals;
    const winRate = closedDeals > 0 ? Number(((d.won_deals / closedDeals) * 100).toFixed(1)) : 0;

    return NextResponse.json({
      ok: true,
      leads: { ...leadStats[0], conversion_rate: leadConversionRate },
      customers: customerStats[0],
      deals: { ...dealStats[0], win_rate: winRate },
      tasks: taskStats[0],
    });
  } catch (err) {
    console.error("[api/analytics/overview] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load analytics overview" }, { status: 500 });
  }
}
