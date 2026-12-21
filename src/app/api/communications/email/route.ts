import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";
import { sendBrevoEmail } from "@/lib/brevo";
import { renderEmailTemplate } from "@/lib/templates";
import { checkRateLimitPersistent } from "@/lib/rateLimit";

export async function POST(request: Request) {
  const auth = await requireAuth(["admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const limit = await checkRateLimitPersistent(`email:${auth.user.userId}`, 30);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Email rate limit exceeded. Please try again later." },
      { status: 429 }
    );
  }

  let body: {
    toEmail?: string;
    toName?: string;
    subject?: string;
    bodyHtml?: string;
    variables?: Record<string, string>;
    lead_id?: string;
    customer_id?: string;
    deal_id?: string;
    is_promotional?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const toEmail = (body.toEmail || "").trim().toLowerCase();
  const toName = (body.toName || "Customer").trim();
  const isPromotional = Boolean(body.is_promotional);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(toEmail) || !body.subject || !body.bodyHtml) {
    return NextResponse.json(
      { ok: false, error: "Recipient email, subject, and bodyHtml are required" },
      { status: 400 }
    );
  }

  try {
    const sql = getSql();

    // Respect marketing unsubscribe for promotional emails
    if (isPromotional) {
      const suppressed = await sql`
        SELECT email FROM email_suppressions WHERE email = ${toEmail} LIMIT 1
      `;
      if (suppressed.length > 0) {
        return NextResponse.json(
          { ok: false, error: "Recipient has unsubscribed from promotional emails." },
          { status: 400 }
        );
      }
    }

    const vars = { ...(body.variables || {}), employee_name: auth.user.name };
    const renderedSubject = renderEmailTemplate(body.subject, vars);
    const renderedBody = renderEmailTemplate(body.bodyHtml, vars);

    const mailRes = await sendBrevoEmail({
      toEmail,
      toName,
      subject: renderedSubject,
      htmlContent: renderedBody,
    });

    const status = mailRes.ok ? "accepted" : "failed";
    const logged = await sql`
      INSERT INTO communication_logs (
        channel, direction, sender_user_id, recipient_email, subject, body,
        status, error_message, lead_id, customer_id, deal_id, is_promotional
      )
      VALUES (
        'email', 'outbound', ${auth.user.userId}, ${toEmail}, ${renderedSubject}, ${renderedBody},
        ${status}, ${mailRes.error ?? null}, ${body.lead_id || null}, ${body.customer_id || null}, ${body.deal_id || null}, ${isPromotional}
      )
      RETURNING *
    `;

    if (!mailRes.ok) {
      return NextResponse.json(
        { ok: false, error: mailRes.error || "Email delivery failed", log: logged[0] },
        { status: 502 }
      );
    }

    return NextResponse.json({ ok: true, log: logged[0] }, { status: 201 });
  } catch (err) {
    console.error("[api/communications/email] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to send email" }, { status: 500 });
  }
}
