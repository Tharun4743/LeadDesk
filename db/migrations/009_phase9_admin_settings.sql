-- Phase 9: Administration, Settings & Integrations Migration

CREATE TABLE IF NOT EXISTS company_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  business_name VARCHAR(160) NOT NULL DEFAULT 'LeadDesk CRM',
  legal_name VARCHAR(160) NOT NULL DEFAULT '',
  website VARCHAR(255) NOT NULL DEFAULT '',
  business_email VARCHAR(255) NOT NULL DEFAULT '',
  phone VARCHAR(40) NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  city VARCHAR(80) NOT NULL DEFAULT '',
  state VARCHAR(80) NOT NULL DEFAULT '',
  country VARCHAR(80) NOT NULL DEFAULT 'India',
  postal_code VARCHAR(32) NOT NULL DEFAULT '',
  default_currency VARCHAR(12) NOT NULL DEFAULT 'INR',
  default_timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO company_settings (id, business_name) VALUES (1, 'LeadDesk CRM') ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS services_catalog (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(120) NOT NULL UNIQUE,
  category VARCHAR(80) NOT NULL DEFAULT 'General',
  description TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO services_catalog (name, category)
VALUES
  ('Web Development', 'Engineering'),
  ('Mobile App Development', 'Engineering'),
  ('UI/UX Design', 'Design'),
  ('AI & Automation', 'AI'),
  ('Cloud & DevOps', 'Infrastructure'),
  ('Consulting', 'Advisory')
ON CONFLICT (name) DO NOTHING;

CREATE TABLE IF NOT EXISTS custom_field_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type VARCHAR(24) NOT NULL CHECK (entity_type IN ('lead', 'customer', 'deal')),
  field_key VARCHAR(64) NOT NULL,
  label VARCHAR(120) NOT NULL,
  field_type VARCHAR(24) NOT NULL CHECK (field_type IN ('text', 'number', 'date', 'boolean', 'select')),
  options JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_required BOOLEAN NOT NULL DEFAULT FALSE,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (entity_type, field_key)
);

CREATE TABLE IF NOT EXISTS security_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  min_password_length INTEGER NOT NULL DEFAULT 8 CHECK (min_password_length >= 8),
  session_ttl_hours INTEGER NOT NULL DEFAULT 24 CHECK (session_ttl_hours >= 1),
  max_login_attempts INTEGER NOT NULL DEFAULT 5 CHECK (max_login_attempts >= 3),
  allow_invitations BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO security_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
