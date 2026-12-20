import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/adminGuard";
import { validateEnquiryInput } from "@/lib/validation";

function parseCsvLines(csvText: string): Array<Record<string, string>> {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const headers = lines[0].split(",").map((h) => h.trim().toLowerCase().replace(/^"|"$/g, ""));
  const rows: Array<Record<string, string>> = [];

  for (let i = 1; i < Math.min(lines.length, 501); i++) {
    const cols = lines[i].split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] ?? "";
    });
    rows.push(obj);
  }
  return rows;
}

export async function POST(request: Request) {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  let body: { csv?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const csvText = typeof body.csv === "string" ? body.csv : "";
  if (!csvText || csvText.length > 1_000_000) {
    return NextResponse.json(
      { ok: false, error: "CSV content is required (max 1MB)" },
      { status: 400 }
    );
  }

  const rawRows = parseCsvLines(csvText);
  const validRows: Array<Record<string, string>> = [];
  const invalidRows: Array<{ row: number; errors: Record<string, string> }> = [];

  rawRows.forEach((raw, idx) => {
    const mapped = {
      customer_name: raw.customer_name || raw.name || "",
      email: raw.email || "",
      phone: raw.phone || "",
      company: raw.company || raw.company_name || "",
      service: raw.service || "Consulting",
      budget: raw.budget || "",
      source: raw.source || "CSV Import",
      message: raw.message || "Imported via CSV",
    };
    const res = validateEnquiryInput(mapped);
    if (res.valid && res.value) {
      validRows.push(res.value as unknown as Record<string, string>);
    } else {
      invalidRows.push({ row: idx + 2, errors: res.errors });
    }
  });

  return NextResponse.json({
    ok: true,
    total: rawRows.length,
    validCount: validRows.length,
    invalidCount: invalidRows.length,
    validRows: validRows.slice(0, 100),
    invalidRows: invalidRows.slice(0, 50),
  });
}
