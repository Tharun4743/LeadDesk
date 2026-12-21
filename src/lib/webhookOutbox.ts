import crypto from "node:crypto";
import { getSql } from "./neon";

export async function enqueueAndDeliverQualifiedWebhook(
  lead: Record<string, unknown>
): Promise<void> {
  const url = process.env.WEBHOOK_URL;
  if (!url) return;

  const leadId = String(lead.id);
  const eventId = `qual_${leadId}_${crypto.randomUUID()}`;
  const payload = {
    event: "lead.qualified",
    event_id: eventId,
    timestamp: new Date().toISOString(),
    data: {
      lead_id: leadId,
      lead_number: lead.lead_number,
      name: lead.customer_name,
      email: lead.email,
      phone: lead.phone,
      company: lead.company,
      budget: lead.budget,
      status: "qualified",
    },
  };

  try {
    const sql = getSql();
    const inserted = await sql`
      INSERT INTO webhook_deliveries (lead_id, event_id, event_type, payload, status)
      VALUES (${leadId}, ${eventId}, 'lead.qualified', ${JSON.stringify(payload)}::jsonb, 'pending')
      ON CONFLICT (event_id) DO NOTHING
      RETURNING id
    `;
    if (inserted.length === 0) return;

    const deliveryId = String(inserted[0].id);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(5000),
      });

      if (res.ok) {
        await sql`
          UPDATE webhook_deliveries
          SET status = 'sent', attempts = 1, last_status_code = ${res.status}, updated_at = NOW()
          WHERE id = ${deliveryId}
        `;
      } else {
        await sql`
          UPDATE webhook_deliveries
          SET status = 'failed', attempts = 1, last_status_code = ${res.status},
              last_error = ${`HTTP ${res.status}`}, next_attempt_at = NOW() + INTERVAL '5 minutes', updated_at = NOW()
          WHERE id = ${deliveryId}
        `;
      }
    } catch (err) {
      await sql`
        UPDATE webhook_deliveries
        SET status = 'failed', attempts = 1,
            last_error = ${err instanceof Error ? err.message : "Network error"},
            next_attempt_at = NOW() + INTERVAL '5 minutes', updated_at = NOW()
        WHERE id = ${deliveryId}
      `;
    }
  } catch (err) {
    console.error("[webhookOutbox] failed:", err);
  }
}

const MAX_WEBHOOK_ATTEMPTS = 5;

/**
 * Retries eligible pending/failed webhook deliveries with exponential backoff.
 */
export async function retryPendingWebhooks(): Promise<{
  checked: number;
  sent: number;
}> {
  const url = process.env.WEBHOOK_URL;
  if (!url) return { checked: 0, sent: 0 };

  const sql = getSql();
  const rows = await sql`
    SELECT id, payload, attempts
    FROM webhook_deliveries
    WHERE status IN ('pending', 'failed')
      AND attempts < ${MAX_WEBHOOK_ATTEMPTS}
      AND next_attempt_at <= NOW()
    ORDER BY next_attempt_at ASC
    LIMIT 10
  `;

  let sent = 0;
  await Promise.allSettled(
    (rows as Array<{ id: string; payload: unknown; attempts: number }>).map(async (row) => {
      const nextAttempt = row.attempts + 1;
      const backoffMinutes = Math.pow(2, nextAttempt) * 5;
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(row.payload),
          signal: AbortSignal.timeout(4000),
        });
        if (res.ok) {
          await sql`
            UPDATE webhook_deliveries
            SET status = 'sent', attempts = ${nextAttempt}, last_status_code = ${res.status}, updated_at = NOW()
            WHERE id = ${row.id}
          `;
          sent++;
        } else {
          await sql`
            UPDATE webhook_deliveries
            SET status = 'failed', attempts = ${nextAttempt}, last_status_code = ${res.status},
                last_error = ${`HTTP ${res.status}`}, next_attempt_at = NOW() + (${backoffMinutes} * INTERVAL '1 minute'), updated_at = NOW()
            WHERE id = ${row.id}
          `;
        }
      } catch (err) {
        await sql`
          UPDATE webhook_deliveries
          SET status = 'failed', attempts = ${nextAttempt},
              last_error = ${err instanceof Error ? err.message : "Network error"},
              next_attempt_at = NOW() + (${backoffMinutes} * INTERVAL '1 minute'), updated_at = NOW()
          WHERE id = ${row.id}
        `;
      }
    })
  );
  return { checked: rows.length, sent };
}
