import { getSql } from "./neon";

export function getClientIp(request: Request): string {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return "unknown";
}

export async function recordAuditLog(params: {
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
}): Promise<void> {
  try {
    const sql = getSql();
    await sql`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, metadata, ip_address)
      VALUES (
        ${params.userId ?? null},
        ${params.action},
        ${params.entityType},
        ${params.entityId ?? null},
        ${JSON.stringify(params.metadata ?? {})}::jsonb,
        ${params.ipAddress ?? null}
      )
    `;
  } catch (err) {
    console.error("[audit] failed to record audit log:", err);
  }
}
