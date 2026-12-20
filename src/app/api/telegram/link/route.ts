import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

export async function DELETE() {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  try {
    const sql = getSql();
    await sql`
      UPDATE telegram_account_links
      SET status = 'unlinked'
      WHERE user_id = ${auth.user.userId}
    `;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/telegram/link] DELETE failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to unlink Telegram" }, { status: 500 });
  }
}
