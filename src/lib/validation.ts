import { parsePhoneNumberFromString } from "libphonenumber-js";

export interface EnquiryInput {
  customer_name: string;
  email: string;
  phone: string;
  company: string;
  service: string;
  budget: string;
  message: string;
  source: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  value?: EnquiryInput;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+\d\s()-]{7,25}$/;

function cleanText(val: unknown, maxLen: number): string {
  if (typeof val !== "string") return "";
  return val.replace(/\s+/g, " ").trim().slice(0, maxLen);
}

export function validateEnquiryInput(body: unknown): ValidationResult {
  const data = (typeof body === "object" && body !== null ? body : {}) as Record<
    string,
    unknown
  >;
  const errors: Record<string, string> = {};

  const customer_name = cleanText(data.customer_name ?? data.name, 120);
  const email = cleanText(data.email, 255).toLowerCase();
  const phone = cleanText(data.phone, 40);
  const company = cleanText(data.company, 160);
  const service = cleanText(data.service, 120);
  const budget = cleanText(data.budget, 80);
  const message =
    typeof data.message === "string" ? data.message.trim().slice(0, 3000) : "";
  const source = cleanText(data.source, 60) || "Website";

  if (customer_name.length < 2) {
    errors.customer_name = "Full name must be at least 2 characters.";
  }
  if (!EMAIL_RE.test(email)) {
    errors.email = "Please enter a valid email address.";
  }
  let normalizedPhone = phone;
  if (phone.startsWith("+")) {
    const parsed = parsePhoneNumberFromString(phone);
    if (!parsed || !parsed.isValid()) {
      errors.phone = "Please enter a valid international phone number.";
    } else {
      normalizedPhone = parsed.number;
    }
  } else if (!PHONE_RE.test(phone)) {
    errors.phone = "Please enter a valid phone number.";
  }
  if (service.length < 2) {
    errors.service = "Please select a required service.";
  }
  if (message.length < 5) {
    errors.message = "Message must be at least 5 characters.";
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    value: {
      customer_name,
      email,
      phone: normalizedPhone,
      company,
      service,
      budget,
      message,
      source,
    },
  };
}
