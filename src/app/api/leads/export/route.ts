import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

function escapeCsv(val: unknown): string {
  const s = String(val ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET(request: Request) {
  const auth = await requireAuth(["super_admin", "admin", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const status = (searchParams.get("status") || "").trim();
  const priority = (searchParams.get("priority") || "").trim();
  const isSalesExec = auth.user.role === "sales_executive";

  try {
    const sql = getSql();
    const rows = await sql`
      SELECT lead_number, customer_name, email, phone, company, service, budget, source, status, priority, created_at
      FROM leads
      WHERE archived = FALSE
        AND (${!isSalesExec} OR assigned_to = ${auth.user.userId})
        AND (${status === ""} OR status = ${status})
        AND (${priority === ""} OR priority = ${priority})
      ORDER BY created_at DESC
      LIMIT 2000
    `;

    const headers = [
      "Lead ID",
      "Customer Name",
      "Email",
      "Phone",
      "Company",
      "Service",
      "Budget",
      "Source",
      "Status",
      "Priority",
      "Created At",
    ];
    const lines = [headers.join(",")];
    for (const r of rows as Array<Record<string, unknown>>) {
      lines.push(
        [
          r.lead_number,
          r.customer_name,
          r.email,
          r.phone,
          r.company,
          r.service,
          r.budget,
          r.source,
          r.status,
          r.priority,
          r.created_at,
        ]
          .map(escapeCsv)
          .join(",")
      );
    }

    return new NextResponse(lines.join("\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="leaddesk-export-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  } catch (err) {
    console.error("[api/leads/export] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to export leads" }, { status: 500 });
  }
}
