import { getSql } from "./neon";
import { notifyNewLead } from "./telegram";
import type { EnquiryInput } from "./validation";

export interface SubmitEnquiryResult {
  outcome: "created" | "updated";
  leadId: string;
  leadNumber: string;
}

/**
 * Persists a customer enquiry in Neon PostgreSQL with 24h duplicate detection,
 * records an activity entry, and triggers a safe Telegram notification.
 */
export async function submitEnquiry(input: EnquiryInput): Promise<SubmitEnquiryResult> {
  const sql = getSql();

  // Check for duplicate submission within the last 24 hours by email or phone
  const duplicates = await sql`
    SELECT id, lead_number
    FROM leads
    WHERE archived = FALSE
      AND created_at >= NOW() - INTERVAL '24 hours'
      AND (email = ${input.email} OR phone = ${input.phone})
    ORDER BY created_at DESC
    LIMIT 1
  `;

  if (duplicates.length > 0) {
    const existing = duplicates[0] as { id: string; lead_number: string };
    await sql`
      UPDATE leads
      SET message = ${input.message},
          service = ${input.service},
          budget = COALESCE(NULLIF(${input.budget}, ''), budget),
          company = COALESCE(NULLIF(${input.company}, ''), company),
          updated_at = NOW()
      WHERE id = ${existing.id}
    `;

    await sql`
      INSERT INTO activities (lead_id, activity_type, description)
      VALUES (${existing.id}, 'DUPLICATE_ENQUIRY', 'Repeat enquiry received within 24h; details updated.')
    `;

    return {
      outcome: "updated",
      leadId: existing.id,
      leadNumber: existing.lead_number,
    };
  }

  const inserted = await sql`
    INSERT INTO leads (
      customer_name, email, phone, company, service, budget, message, source, status, priority
    )
    VALUES (
      ${input.customer_name},
      ${input.email},
      ${input.phone},
      ${input.company},
      ${input.service},
      ${input.budget},
      ${input.message},
      ${input.source},
      'NEW',
      'MEDIUM'
    )
    RETURNING id, lead_number, customer_name, email, phone, company, service, budget, source, status, created_at
  `;

  const lead = inserted[0] as {
    id: string;
    lead_number: string;
    customer_name: string;
    email: string;
    phone: string;
    company: string;
    service: string;
    budget: string;
    source: string;
    status: string;
    created_at: string;
  };

  await sql`
    INSERT INTO activities (lead_id, activity_type, description)
    VALUES (${lead.id}, 'LEAD_CREATED', ${`Enquiry submitted via ${lead.source} for ${lead.service}`})
  `;

  // Fire-and-forget Telegram notification so customer response is not blocked by external API retries
  void notifyNewLead(lead);

  return {
    outcome: "created",
    leadId: lead.id,
    leadNumber: lead.lead_number,
  };
}
