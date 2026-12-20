-- Phase 7: Communication & Notification Management Migration

CREATE TABLE IF NOT EXISTS user_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_type VARCHAR(48) NOT NULL,
  title VARCHAR(160) NOT NULL,
  message TEXT NOT NULL DEFAULT '',
  entity_type VARCHAR(32),
  entity_id UUID,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_notifications_unread ON user_notifications (user_id, is_read, created_at DESC);

CREATE TABLE IF NOT EXISTS notification_preferences (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  in_app_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  email_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  telegram_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  assignment_alerts BOOLEAN NOT NULL DEFAULT TRUE,
  task_reminders BOOLEAN NOT NULL DEFAULT TRUE,
  followup_alerts BOOLEAN NOT NULL DEFAULT TRUE,
  deal_updates BOOLEAN NOT NULL DEFAULT TRUE,
  daily_summary BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notification_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_key VARCHAR(64) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  subject VARCHAR(200) NOT NULL,
  body_html TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_system BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO notification_templates (template_key, name, subject, body_html, is_system)
VALUES
  (
    'lead_acknowledgement',
    'Lead Acknowledgement',
    'Thank you for contacting LeadDesk ({{lead_number}})',
    '<p>Hi {{customer_name}},</p><p>Thank you for reaching out. Your enquiry reference is <strong>{{lead_number}}</strong>. Our team will get back to you shortly.</p>',
    TRUE
  ),
  (
    'customer_followup',
    'Customer Follow-up',
    'Following up on your enquiry — {{company_name}}',
    '<p>Hi {{customer_name}},</p><p>I wanted to follow up regarding your recent enquiry. Please let us know a convenient time to connect.</p><p>Best regards,<br/>{{employee_name}}</p>',
    FALSE
  ),
  (
    'deal_won',
    'Deal Won',
    'Welcome aboard! {{deal_title}}',
    '<p>Hi {{customer_name}},</p><p>We are excited to get started on <strong>{{deal_title}}</strong>.</p><p>Best regards,<br/>{{employee_name}}</p>',
    FALSE
  )
ON CONFLICT (template_key) DO NOTHING;

CREATE TABLE IF NOT EXISTS communication_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  channel VARCHAR(24) NOT NULL DEFAULT 'email',
  direction VARCHAR(16) NOT NULL DEFAULT 'outbound',
  sender_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  recipient_email VARCHAR(255) NOT NULL DEFAULT '',
  subject VARCHAR(255) NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  status VARCHAR(24) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'delivered', 'failed', 'bounced')),
  error_message TEXT,
  lead_id UUID REFERENCES leads(id) ON DELETE SET NULL,
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  deal_id UUID REFERENCES deals(id) ON DELETE SET NULL,
  is_promotional BOOLEAN NOT NULL DEFAULT FALSE,
  attempts INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_comm_logs_lead ON communication_logs (lead_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comm_logs_customer ON communication_logs (customer_id, created_at DESC);

CREATE TABLE IF NOT EXISTS email_suppressions (
  email VARCHAR(255) PRIMARY KEY,
  reason VARCHAR(160) NOT NULL DEFAULT 'User unsubscribed',
  unsubscribed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
