import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";
import { escapeCsvSafe } from "@/lib/csv";
import { getClientIp, recordAuditLog } from "@/lib/audit";

export async function GET(request: Request) {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager"]);
  if (!auth.ok) return auth.response;

  try {
    const sql = getSql();
    const rows = await sql`
      SELECT d.deal_number, d.title, d.amount, d.currency, d.probability, d.expected_revenue,
             d.status, d.expected_close_date, d.actual_close_date, u.name AS owner_name, d.created_at
      FROM deals d
      LEFT JOIN users u ON d.owner_id = u.id
      WHERE d.archived = FALSE
      ORDER BY d.created_at DESC
      LIMIT 2000
    `;

    const headers = [
      "Deal ID",
      "Title",
      "Amount",
      "Currency",
      "Probability",
      "Expected Revenue",
      "Status",
      "Expected Close",
      "Actual Close",
      "Owner",
      "Created At",
    ];
    const lines = [headers.join(",")];
    for (const r of rows as Array<Record<string, unknown>>) {
      lines.push(
        [
          r.deal_number,
          r.title,
          r.amount,
          r.currency,
          r.probability,
          r.expected_revenue,
          r.status,
          r.expected_close_date,
          r.actual_close_date,
          r.owner_name,
          r.created_at,
        ]
          .map(escapeCsvSafe)
          .join(",")
      );
    }

    await recordAuditLog({
      userId: auth.user.userId,
      action: "SALES_REPORT_EXPORTED",
      entityType: "report",
      ipAddress: getClientIp(request),
    });

    return new NextResponse(lines.join("\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="leaddesk-sales-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  } catch (err) {
    console.error("[api/reports/sales-export] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to export sales report" }, { status: 500 });
  }
}
