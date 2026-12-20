import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";
import { hashToken } from "@/lib/auth";

export async function POST() {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  try {
    const sql = getSql();
    const rawToken = crypto.randomBytes(24).toString("hex");
    const tokenHash = hashToken(rawToken);

    await sql`
      INSERT INTO telegram_linking_tokens (user_id, token_hash, expires_at)
      VALUES (${auth.user.userId}, ${tokenHash}, NOW() + INTERVAL '15 minutes')
    `;

    const botUsername = process.env.TELEGRAM_BOT_USERNAME || "LeadDesk_Connect_Bot";
    return NextResponse.json({
      ok: true,
      deepLink: `https://t.me/${botUsername}?start=${rawToken}`,
      expiresInMinutes: 15,
    });
  } catch (err) {
    console.error("[api/telegram/link-token] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to create linking token" }, { status: 500 });
  }
}
