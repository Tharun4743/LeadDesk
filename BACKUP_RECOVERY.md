# Backup & Recovery (Neon Free Tier)

## Free-Tier Limitations
- Neon Free Tier provides limited point-in-time history; automated external backups are not included.

## Recommended Backup Procedure
1. **Logical Dump (`pg_dump`):**
   ```bash
   pg_dump "$DATABASE_URL" --format=custom --no-owner --file="leaddesk-$(date +%F).dump"
   ```
2. **CSV Exports:** Use `/api/leads/export`, `/api/customers/export`, and `/api/reports/sales-export` from the Admin Dashboard.
3. **Restore to a Separate Database:**
   ```bash
   pg_restore --dbname="$NEW_DATABASE_URL" --no-owner leaddesk-YYYY-MM-DD.dump
   ```
Never commit `.dump` or `.csv` backup files to Git.
