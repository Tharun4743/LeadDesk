import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";
import { getClientIp, recordAuditLog } from "@/lib/audit";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireAuth(["admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { id: leadId } = await context.params;
  let body: {
    existingCustomerId?: string;
    existingCompanyId?: string;
    createCompanyName?: string;
    customerType?: "individual" | "business";
  } = {};
  try {
    body = await request.json();
  } catch {
    // allow empty body
  }

  try {
    const sql = getSql();
    const leads = await sql`SELECT * FROM leads WHERE id = ${leadId} LIMIT 1`;
    if (leads.length === 0) {
      return NextResponse.json({ ok: false, error: "Lead not found" }, { status: 404 });
    }
    const lead = leads[0] as {
      id: string;
      customer_name: string;
      email: string;
      phone: string;
      company: string;
      assigned_to: string | null;
      converted_customer_id: string | null;
    };

    // Idempotency: if already converted, return existing customer ID
    if (lead.converted_customer_id) {
      return NextResponse.json({
        ok: true,
        alreadyConverted: true,
        customerId: lead.converted_customer_id,
      });
    }

    let companyId: string | null = body.existingCompanyId || null;
    if (!companyId && (body.createCompanyName || lead.company)) {
      const compName = (body.createCompanyName || lead.company).trim();
      if (compName) {
        const compRows = await sql`
          INSERT INTO companies (name, assigned_to)
          VALUES (${compName}, ${lead.assigned_to || auth.user.userId})
          RETURNING id
        `;
        companyId = String(compRows[0].id);
      }
    }

    let customerId: string;
    if (body.existingCustomerId) {
      customerId = body.existingCustomerId;
    } else {
      const custType = body.customerType || (companyId ? "business" : "individual");
      const custRows = await sql`
        INSERT INTO customers (
          customer_name, email, phone, customer_type, company_id, status, assigned_to
        )
        VALUES (
          ${lead.customer_name},
          ${lead.email},
          ${lead.phone},
          ${custType},
          ${companyId},
          'active',
          ${lead.assigned_to || auth.user.userId}
        )
        RETURNING id
      `;
      customerId = String(custRows[0].id);
    }

    await sql`
      UPDATE leads
      SET status = 'CONVERTED',
          converted_customer_id = ${customerId},
          converted_at = NOW(),
          converted_by = ${auth.user.userId},
          updated_at = NOW()
      WHERE id = ${leadId}
    `;

    await sql`
      INSERT INTO activities (lead_id, user_id, activity_type, description)
      VALUES (${leadId}, ${auth.user.userId}, 'LEAD_CONVERTED', ${`Lead converted to customer ${customerId}`})
    `;

    await recordAuditLog({
      userId: auth.user.userId,
      action: "LEAD_CONVERTED",
      entityType: "customer",
      entityId: customerId,
      metadata: { leadId },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true, customerId, companyId }, { status: 201 });
  } catch (err) {
    console.error("[api/leads/:id/convert] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to convert lead" }, { status: 500 });
  }
}
