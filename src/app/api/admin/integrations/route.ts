import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/adminGuard";

export async function GET() {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  return NextResponse.json({
    ok: true,
    integrations: [
      {
        provider: "neon",
        name: "Neon PostgreSQL",
        configured: Boolean(process.env.DATABASE_URL),
      },
      {
        provider: "telegram",
        name: "Telegram Bot API",
        configured: Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID),
      },
      {
        provider: "brevo",
        name: "Brevo Free Tier Email",
        configured: Boolean(process.env.BREVO_API_KEY),
      },
      {
        provider: "website",
        name: "Public Website Enquiry API (/api/enquiries)",
        configured: true,
      },
    ],
  });
}
