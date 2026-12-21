import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

export async function GET() {
  const auth = await requireAuth(["admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  try {
    const sql = getSql();
    const isSalesExec = auth.user.role === "sales_executive";

    const [statusCounts, dailyTrends, sourceDist, serviceDist, upcomingFollowUps, recentLogs] =
      await Promise.all([
        sql`
          SELECT status, COUNT(*)::int AS count
          FROM leads
          WHERE archived = FALSE
            AND (${!isSalesExec} OR assigned_to = ${auth.user.userId})
          GROUP BY status
        `,
        sql`
          SELECT TO_CHAR(DATE(created_at), 'YYYY-MM-DD') AS day, COUNT(*)::int AS count
          FROM leads
          WHERE archived = FALSE
            AND created_at >= NOW() - INTERVAL '30 days'
            AND (${!isSalesExec} OR assigned_to = ${auth.user.userId})
          GROUP BY DATE(created_at)
          ORDER BY DATE(created_at) ASC
        `,
        sql`
          SELECT source, COUNT(*)::int AS count
          FROM leads
          WHERE archived = FALSE
            AND (${!isSalesExec} OR assigned_to = ${auth.user.userId})
          GROUP BY source
          ORDER BY count DESC
        `,
        sql`
          SELECT service, COUNT(*)::int AS count
          FROM leads
          WHERE archived = FALSE
            AND (${!isSalesExec} OR assigned_to = ${auth.user.userId})
          GROUP BY service
          ORDER BY count DESC
        `,
        sql`
          SELECT f.id, f.lead_id, f.scheduled_at, f.notes, f.status,
                 l.lead_number, l.customer_name, u.name AS assigned_to_name
          FROM follow_ups f
          JOIN leads l ON f.lead_id = l.id
          LEFT JOIN users u ON f.assigned_to = u.id
          WHERE f.status = 'PENDING'
            AND (${!isSalesExec} OR f.assigned_to = ${auth.user.userId})
          ORDER BY f.scheduled_at ASC
          LIMIT 25
        `,
        sql`
          SELECT nl.*, l.lead_number, l.customer_name
          FROM notification_logs nl
          LEFT JOIN leads l ON nl.lead_id = l.id
          ORDER BY nl.sent_at DESC
          LIMIT 30
        `,
      ]);

    const byStatus: Record<string, number> = {};
    let total = 0;
    for (const row of statusCounts as Array<{ status: string; count: number }>) {
      byStatus[row.status] = row.count;
      total += row.count;
    }

    const converted = byStatus["CONVERTED"] ?? 0;
    const conversionRate = total > 0 ? Number(((converted / total) * 100).toFixed(1)) : 0;

    return NextResponse.json({
      ok: true,
      summary: {
        total,
        new: byStatus["NEW"] ?? 0,
        contacted: byStatus["CONTACTED"] ?? 0,
        qualified: byStatus["QUALIFIED"] ?? 0,
        proposalSent: byStatus["PROPOSAL SENT"] ?? 0,
        negotiation: byStatus["NEGOTIATION"] ?? 0,
        converted,
        lost: byStatus["LOST"] ?? 0,
        spam: byStatus["SPAM"] ?? 0,
        conversionRate,
      },
      charts: {
        byStatus: statusCounts,
        dailyTrends,
        sourceDistribution: sourceDist,
        serviceDistribution: serviceDist,
      },
      upcomingFollowUps,
      recentNotifications: recentLogs,
    });
  } catch (err) {
    console.error("[api/dashboard/stats] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load stats" }, { status: 500 });
  }
}
