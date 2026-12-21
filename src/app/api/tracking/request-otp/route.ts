import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { hashOtp } from "@/lib/auth";
import { sendBrevoEmail } from "@/lib/brevo";
import { checkRateLimitPersistent } from "@/lib/rateLimit";
import { getClientIp } from "@/lib/audit";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = await checkRateLimitPersistent(`track:${ip}`);
  if (!limit.allowed) {
    return NextResponse.json({ ok: false, error: "Too many requests. Please try again later." }, { status: 429 });
  }

  let body: { lead_number?: string; email?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const leadNumber = (body.lead_number || "").trim().toUpperCase();
  const email = (body.email || "").trim().toLowerCase();
  if (!/^LD-\d{4,}$/.test(leadNumber) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { ok: false, error: "The Enquiry ID or email address you entered is incorrect. Please check both details and try again." },
      { status: 400 }
    );
  }

  try {
    const sql = getSql();
    const leads = await sql`
      SELECT id, customer_name, email, lead_number
      FROM leads
      WHERE lead_number = ${leadNumber} AND email = ${email} AND archived = FALSE
      LIMIT 1
    `;

    if (leads.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          error: "The Enquiry ID or email address you entered is incorrect. Please check both details and try again.",
        },
        { status: 404 }
      );
    }

    const lead = leads[0] as { id: string; customer_name: string; email: string; lead_number: string };
    const code = String(crypto.randomInt(100000, 999999));
    const otpHash = hashOtp(code);

    // Invalidate previous unused OTPs for this lead+email
    await sql`
      UPDATE enquiry_tracking_otps
      SET used_at = NOW()
      WHERE lead_id = ${lead.id} AND email = ${lead.email} AND used_at IS NULL
    `;

    const inserted = await sql`
      INSERT INTO enquiry_tracking_otps (lead_id, email, otp_hash, expires_at)
      VALUES (${lead.id}, ${lead.email}, ${otpHash}, NOW() + INTERVAL '15 minutes')
      RETURNING id
    `;

    const mailRes = await sendBrevoEmail({
      toEmail: lead.email,
      toName: lead.customer_name,
      subject: `LeadDesk Enquiry Verification Code (${lead.lead_number})`,
      htmlContent: `
        <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:20px;">
          <h2>Enquiry Tracking Verification</h2>
          <p>Hi ${lead.customer_name},</p>
          <p>Use this 6-digit code to view the live status of your enquiry <strong>${lead.lead_number}</strong>:</p>
          <p style="font-size:28px;font-weight:bold;letter-spacing:4px;margin:16px 0;">${code}</p>
          <p>This code expires in 15 minutes.</p>
        </div>
      `,
    });

    if (!mailRes.ok && inserted[0]?.id) {
      await sql`DELETE FROM enquiry_tracking_otps WHERE id = ${inserted[0].id}`;
      return NextResponse.json({ ok: false, error: "Failed to send verification code" }, { status: 502 });
    }

    return NextResponse.json({
      ok: true,
      message: "If a matching enquiry exists, a 6-digit verification code has been sent.",
    });
  } catch (err) {
    console.error("[api/tracking/request-otp] error:", err);
    return NextResponse.json({ ok: false, error: "Failed to send verification code" }, { status: 500 });
  }
}
