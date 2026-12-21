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
    const leads = await sql`SELECT * FROM leads WHERE id = ${id} LIMIT 1`;
    if (leads.length === 0) {
      return NextResponse.json({ ok: false, error: "Lead not found" }, { status: 404 });
    }
    const lead = leads[0] as {
      email: string;
      phone: string;
      company: string;
      converted_customer_id: string | null;
    };

    const [matchingCustomers, matchingCompanies] = await Promise.all([
      sql`
        SELECT id, customer_number, customer_name, email, phone
        FROM customers
        WHERE archived = FALSE AND (
          (email <> '' AND email = ${lead.email})
          OR (phone <> '' AND phone = ${lead.phone})
        )
        LIMIT 10
      `,
      lead.company
        ? sql`SELECT id, name, industry FROM companies WHERE archived = FALSE AND name ILIKE ${lead.company} LIMIT 5`
        : Promise.resolve([]),
    ]);

    return NextResponse.json({
      ok: true,
      alreadyConverted: Boolean(lead.converted_customer_id),
      convertedCustomerId: lead.converted_customer_id,
      matchingCustomers,
      matchingCompanies,
    });
  } catch (err) {
    console.error("[api/leads/:id/conversion-preview] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to preview conversion" }, { status: 500 });
  }
}
