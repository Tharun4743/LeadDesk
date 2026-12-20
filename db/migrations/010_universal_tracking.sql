-- Phase 10+: Universal Customer Enquiry Tracking Engine

ALTER TABLE leads
  ADD COLUMN IF NOT EXISTS tracking_status VARCHAR(64) NOT NULL DEFAULT 'Received',
  ADD COLUMN IF NOT EXISTS outcome VARCHAR(64),
  ADD COLUMN IF NOT EXISTS expected_response_date DATE;

CREATE TABLE IF NOT EXISTS enquiry_tracking_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  event_type VARCHAR(48) NOT NULL,
  event_title VARCHAR(160) NOT NULL,
  internal_description TEXT NOT NULL DEFAULT '',
  customer_description TEXT NOT NULL DEFAULT '',
  visibility VARCHAR(16) NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'internal')),
  actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
  previous_status VARCHAR(64),
  new_status VARCHAR(64),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tracking_events_lead ON enquiry_tracking_events (lead_id, visibility, created_at DESC);

CREATE TABLE IF NOT EXISTS enquiry_tracking_next_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  action_title VARCHAR(160) NOT NULL,
  customer_description TEXT NOT NULL DEFAULT '',
  owner_type VARCHAR(24) NOT NULL DEFAULT 'team' CHECK (owner_type IN ('customer', 'team', 'external')),
  due_date DATE,
  customer_action_required BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(24) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'completed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS enquiry_tracking_otps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL,
  otp_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
