import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/adminGuard";
import { sendTestTelegramNotification } from "@/lib/telegram";

export async function GET() {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  const result = await sendTestTelegramNotification();
  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error || "Telegram test failed" },
      { status: 502 }
    );
  }
  return NextResponse.json({ ok: true, message: "Test notification sent" });
}
