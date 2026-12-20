import { getSql } from "./neon";
import { sendBrevoEmail } from "./brevo";
import { renderEmailTemplate } from "./templates";

const FINAL_STATUSES = ["Completed", "Accepted", "Not Proceeding", "Cancelled", "Closed"] as const;
export type FinalStatus = (typeof FINAL_STATUSES)[number];

export function isFinalStatus(status: string | undefined): status is FinalStatus {
  return Boolean(status && (FINAL_STATUSES as readonly string[]).includes(status));
}

const TEMPLATES: Record<FinalStatus, { subject: string; body: string }> = {
  Completed: {
    subject: "Your enquiry has been completed – {{reference_id}}",
    body: `<p>Hello {{customer_name}},</p>
<p>We are pleased to inform you that your enquiry has been successfully completed.</p>
<p><strong>Reference ID:</strong> {{reference_id}}<br/><strong>Service:</strong> {{service_name}}<br/><strong>Final Status:</strong> Completed</p>
<p>Thank you for choosing our services. We appreciate the opportunity to assist you.</p>
<p><a href="{{tracking_url}}" style="display:inline-block;background:#4F46E5;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:600;">View Enquiry Details</a></p>`,
  },
  Accepted: {
    subject: "Your enquiry has been accepted – {{reference_id}}",
    body: `<p>Hello {{customer_name}},</p>
<p>We are pleased to confirm that your enquiry has been accepted.</p>
<p><strong>Reference ID:</strong> {{reference_id}}<br/><strong>Service:</strong> {{service_name}}<br/><strong>Final Status:</strong> Accepted</p>
<p>Our team will communicate the relevant next steps with you.</p>
<p><a href="{{tracking_url}}" style="display:inline-block;background:#4F46E5;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:600;">View Enquiry Details</a></p>`,
  },
  "Not Proceeding": {
    subject: "Update on your enquiry – {{reference_id}}",
    body: `<p>Hello {{customer_name}},</p>
<p>We would like to inform you that your enquiry has been marked as Not Proceeding.</p>
<p><strong>Reference ID:</strong> {{reference_id}}<br/><strong>Service:</strong> {{service_name}}</p>
<p>{{customer_visible_reason}}</p>
<p>If you have any questions or would like to discuss this further, please contact our team.</p>
<p><a href="{{tracking_url}}" style="display:inline-block;background:#4F46E5;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:600;">View Enquiry Details</a></p>`,
  },
  Cancelled: {
    subject: "Your enquiry has been cancelled – {{reference_id}}",
    body: `<p>Hello {{customer_name}},</p>
<p>This email confirms that your enquiry has been marked as cancelled.</p>
<p><strong>Reference ID:</strong> {{reference_id}}<br/><strong>Service:</strong> {{service_name}}</p>
<p>{{customer_visible_reason}}</p>
<p>If you did not request this cancellation or believe it was made in error, please contact our team.</p>
<p><a href="{{tracking_url}}" style="display:inline-block;background:#4F46E5;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:600;">View Enquiry Details</a></p>`,
  },
  Closed: {
    subject: "Your enquiry has been closed – {{reference_id}}",
    body: `<p>Hello {{customer_name}},</p>
<p>We would like to inform you that your enquiry has been closed.</p>
<p><strong>Reference ID:</strong> {{reference_id}}<br/><strong>Service:</strong> {{service_name}}</p>
<p>{{customer_visible_reason}}</p>
<p>If you require further assistance, please contact our team.</p>
<p><a href="{{tracking_url}}" style="display:inline-block;background:#4F46E5;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:600;">View Enquiry Details</a></p>`,
  },
};

export async function sendFinalStatusEmail(params: {
  leadId: string;
  referenceId: string;
  customerName: string;
  customerEmail: string;
  serviceName: string;
  finalStatus: FinalStatus;
  customerVisibleReason?: string;
  actorUserId: string;
}): Promise<void> {
  const tpl = TEMPLATES[params.finalStatus];
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const vars = {
    reference_id: params.referenceId,
    customer_name: params.customerName,
    service_name: params.serviceName,
    customer_visible_reason: params.customerVisibleReason || "",
    tracking_url: `${baseUrl}/track-enquiry`,
  };

  const subject = renderEmailTemplate(tpl.subject, vars);
  const bodyHtml = renderEmailTemplate(tpl.body, vars);

  const mailRes = await sendBrevoEmail({
    toEmail: params.customerEmail,
    toName: params.customerName,
    subject,
    htmlContent: bodyHtml,
  });

  try {
    const sql = getSql();
    await sql`
      INSERT INTO communication_logs (
        channel, direction, sender_user_id, recipient_email, subject, body,
        status, error_message, lead_id, is_promotional
      )
      VALUES (
        'email', 'outbound', ${params.actorUserId}, ${params.customerEmail}, ${subject}, ${bodyHtml},
        ${mailRes.ok ? "accepted" : "failed"}, ${mailRes.error ?? null}, ${params.leadId}, FALSE
      )
    `;
  } catch (err) {
    console.error("[finalStatusEmail] failed to log communication:", err);
  }
}
