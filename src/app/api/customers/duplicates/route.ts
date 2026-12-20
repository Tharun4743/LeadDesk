import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

export async function GET() {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  try {
    const sql = getSql();
    const duplicates = await sql`
      SELECT id, customer_number, customer_name, email, phone, customer_type, status, created_at
      FROM customers
      WHERE archived = FALSE
        AND (
          (email <> '' AND email IN (SELECT email FROM customers WHERE archived = FALSE AND email <> '' GROUP BY email HAVING COUNT(*) > 1))
          OR (phone <> '' AND phone IN (SELECT phone FROM customers WHERE archived = FALSE AND phone <> '' GROUP BY phone HAVING COUNT(*) > 1))
        )
      ORDER BY email, created_at ASC
      LIMIT 100
    `;
    return NextResponse.json({ ok: true, duplicates });
  } catch (err) {
    console.error("[api/customers/duplicates] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to find duplicates" }, { status: 500 });
  }
}
