import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let sqlClient: NeonQueryFunction<false, false> | null = null;

/**
 * Returns a cached Neon serverless SQL client.
 * Throws a clear error if DATABASE_URL is missing.
 */
export function getSql(): NeonQueryFunction<false, false> {
  if (sqlClient) return sqlClient;
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not configured. Set it in .env.local or Vercel Environment Variables."
    );
  }
  sqlClient = neon(url);
  return sqlClient;
}
