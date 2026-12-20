export const LEAD_STATUSES = [
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "PROPOSAL SENT",
  "NEGOTIATION",
  "CONVERTED",
  "LOST",
  "SPAM",
] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LEAD_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;
export type LeadPriority = (typeof LEAD_PRIORITIES)[number];

export const USER_ROLES = ["super_admin", "admin", "sales_manager", "sales_executive"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ENQUIRY_SOURCES = [
  "Website",
  "Contact Form",
  "Service Enquiry",
  "Request a Callback",
  "Direct Enquiry",
] as const;

export const SERVICE_OPTIONS = [
  "Web Development",
  "Mobile App Development",
  "UI/UX Design",
  "AI & Automation",
  "Cloud & DevOps",
  "SEO & Digital Marketing",
  "Consulting",
  "Other",
] as const;

export const BUDGET_OPTIONS = [
  "Under ₹25,000",
  "₹25,000 – ₹50,000",
  "₹50,000 – ₹2,00,000",
  "Above ₹2,00,000",
  "Not Disclosed",
] as const;

export const HONEYPOT_FIELD = "website_url";
export const SESSION_COOKIE_NAME = "leaddesk_session";
export const RATE_LIMIT_MAX = 5;
export const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour
