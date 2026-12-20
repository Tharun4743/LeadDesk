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

export async function GET() {
  const auth = await requireAuth(["super_admin", "admin", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const isSalesExec = auth.user.role === "sales_executive";
  try {
    const sql = getSql();
    const rows = await sql`
      SELECT c.customer_number, c.customer_name, c.email, c.phone, c.customer_type,
             comp.name AS company_name, c.status, c.industry, c.city, c.country, c.created_at
      FROM customers c
      LEFT JOIN companies comp ON c.company_id = comp.id
      WHERE c.archived = FALSE
        AND (${!isSalesExec} OR c.assigned_to = ${auth.user.userId})
      ORDER BY c.created_at DESC
      LIMIT 2000
    `;

    const headers = [
      "Customer ID",
      "Name",
      "Email",
      "Phone",
      "Type",
      "Company",
      "Status",
      "Industry",
      "City",
      "Country",
      "Created At",
    ];
    const lines = [headers.join(",")];
    for (const r of rows as Array<Record<string, unknown>>) {
      lines.push(
        [
          r.customer_number,
          r.customer_name,
          r.email,
          r.phone,
          r.customer_type,
          r.company_name,
          r.status,
          r.industry,
          r.city,
          r.country,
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
        "Content-Disposition": `attachment; filename="leaddesk-customers-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  } catch (err) {
    console.error("[api/customers/export] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to export customers" }, { status: 500 });
  }
}
