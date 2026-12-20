-- Phase 4: Sales Pipeline & Deal Management Migration
CREATE SEQUENCE IF NOT EXISTS deal_number_seq START 1;

CREATE TABLE IF NOT EXISTS pipelines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(120) NOT NULL UNIQUE,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pipeline_stages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pipeline_id UUID NOT NULL REFERENCES pipelines(id) ON DELETE CASCADE,
  name VARCHAR(80) NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  probability INTEGER NOT NULL DEFAULT 0 CHECK (probability >= 0 AND probability <= 100),
  is_won BOOLEAN NOT NULL DEFAULT FALSE,
  is_lost BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pipeline_stages_pipeline ON pipeline_stages (pipeline_id, position);

CREATE TABLE IF NOT EXISTS deals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_number VARCHAR(20) NOT NULL UNIQUE
    DEFAULT ('DEAL-' || LPAD(nextval('deal_number_seq')::text, 4, '0')),
  title VARCHAR(160) NOT NULL,
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  company_id UUID REFERENCES companies(id) ON DELETE SET NULL,
  lead_id UUID REFERENCES leads(id) ON DELETE SET NULL,
  pipeline_id UUID NOT NULL REFERENCES pipelines(id),
  stage_id UUID NOT NULL REFERENCES pipeline_stages(id),
  amount NUMERIC(14, 2) NOT NULL DEFAULT 0,
  currency VARCHAR(12) NOT NULL DEFAULT 'INR',
  probability INTEGER NOT NULL DEFAULT 10 CHECK (probability >= 0 AND probability <= 100),
  expected_revenue NUMERIC(14, 2) GENERATED ALWAYS AS (ROUND(amount * (probability / 100.0), 2)) STORED,
  expected_close_date DATE,
  actual_close_date DATE,
  owner_id UUID REFERENCES users(id) ON DELETE SET NULL,
  priority VARCHAR(16) NOT NULL DEFAULT 'MEDIUM'
    CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
  description TEXT NOT NULL DEFAULT '',
  status VARCHAR(16) NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'won', 'lost')),
  lost_reason TEXT NOT NULL DEFAULT '',
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  archived BOOLEAN NOT NULL DEFAULT FALSE,
  archived_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_deals_pipeline_stage ON deals (pipeline_id, stage_id);
CREATE INDEX IF NOT EXISTS idx_deals_owner ON deals (owner_id);
CREATE INDEX IF NOT EXISTS idx_deals_status ON deals (status, archived);

CREATE TABLE IF NOT EXISTS deal_stage_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  from_stage_id UUID REFERENCES pipeline_stages(id) ON DELETE SET NULL,
  to_stage_id UUID NOT NULL REFERENCES pipeline_stages(id) ON DELETE CASCADE,
  changed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS deal_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  activity_type VARCHAR(48) NOT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_deal_activities_deal ON deal_activities (deal_id, created_at DESC);

-- Seed default pipeline & stages
WITH default_p AS (
  INSERT INTO pipelines (name, is_default)
  VALUES ('Default Sales Pipeline', TRUE)
  ON CONFLICT (name) DO UPDATE SET is_default = TRUE
  RETURNING id
)
INSERT INTO pipeline_stages (pipeline_id, name, position, probability, is_won, is_lost)
SELECT id, s.name, s.pos, s.prob, s.is_won, s.is_lost
FROM default_p,
(VALUES
  ('New Opportunity', 1, 10, FALSE, FALSE),
  ('Qualified', 2, 30, FALSE, FALSE),
  ('Proposal', 3, 60, FALSE, FALSE),
  ('Negotiation', 4, 80, FALSE, FALSE),
  ('Won', 5, 100, TRUE, FALSE),
  ('Lost', 6, 0, FALSE, TRUE)
) AS s(name, pos, prob, is_won, is_lost)
WHERE NOT EXISTS (SELECT 1 FROM pipeline_stages WHERE pipeline_id = default_p.id);
