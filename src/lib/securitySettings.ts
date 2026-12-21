import { getSql } from "./neon";

export interface SecuritySettings {
  min_password_length: number;
  session_ttl_hours: number;
  max_login_attempts: number;
}

const DEFAULT_SETTINGS: SecuritySettings = {
  min_password_length: 8,
  session_ttl_hours: 24,
  max_login_attempts: 5,
};

export async function getSecuritySettings(): Promise<SecuritySettings> {
  try {
    const sql = getSql();
    const rows = await sql`
      SELECT min_password_length, session_ttl_hours, max_login_attempts
      FROM security_settings
      WHERE id = 1
      LIMIT 1
    `;
    if (rows.length === 0) return DEFAULT_SETTINGS;
    const row = rows[0] as Partial<SecuritySettings>;
    return {
      min_password_length: Math.max(8, Number(row.min_password_length ?? 8)),
      session_ttl_hours: Math.max(1, Number(row.session_ttl_hours ?? 24)),
      max_login_attempts: Math.max(3, Number(row.max_login_attempts ?? 5)),
    };
  } catch (err) {
    console.error("[securitySettings] Failed to load settings, using defaults:", err);
    return DEFAULT_SETTINGS;
  }
}
