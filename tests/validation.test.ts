import { describe, it, expect } from "vitest";
import { validateEnquiryInput } from "../src/lib/validation";

describe("validateEnquiryInput", () => {
  it("accepts a valid enquiry", () => {
    const res = validateEnquiryInput({
      customer_name: "Rahul Kumar",
      email: "rahul@example.com",
      phone: "+91 98765 43210",
      company: "ABC Technologies",
      service: "Web Development",
      budget: "₹50,000 – ₹2,00,000",
      source: "Website",
      message: "Need a modern company website with CRM integration.",
    });
    expect(res.valid).toBe(true);
    expect(res.value?.customer_name).toBe("Rahul Kumar");
    expect(res.value?.email).toBe("rahul@example.com");
  });

  it("rejects invalid email and short message", () => {
    const res = validateEnquiryInput({
      customer_name: "A",
      email: "not-an-email",
      phone: "123",
      service: "",
      message: "hi",
    });
    expect(res.valid).toBe(false);
    expect(res.errors.customer_name).toBeDefined();
    expect(res.errors.email).toBeDefined();
    expect(res.errors.phone).toBeDefined();
    expect(res.errors.service).toBeDefined();
    expect(res.errors.message).toBeDefined();
  });
});
