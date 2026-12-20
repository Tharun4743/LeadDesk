import { describe, it, expect, vi, beforeEach } from "vitest";

/**
 * Part 2 — automated tests for the 24-hour duplicate rule:
 * the same email OR phone within 24 hours must UPDATE the existing lead
 * instead of creating a new one.
 *
 * The Neon client and Telegram notifier are mocked so this runs without a
 * database or network. The fake `sql` tagged-template function inspects the
 * generated query text and returns canned rows.
 */

const { state, executed } = vi.hoisted(() => ({
  state: {
    duplicateRows: [] as Array<{ id: string; lead_number: string }>,
  },
  executed: [] as string[],
}));

vi.mock("../src/lib/neon", () => ({
  getSql: () =>
    (strings: TemplateStringsArray, ..._values: unknown[]) => {
      const query = strings.join(" ");
      executed.push(query);
      if (/SELECT[\s\S]*FROM\s+leads/i.test(query)) {
        return Promise.resolve(state.duplicateRows);
      }
      if (/INSERT\s+INTO\s+leads/i.test(query)) {
        return Promise.resolve([
          {
            id: "lead-new-1",
            lead_number: "LD-0001",
            customer_name: "Rahul Kumar",
            email: "rahul@example.com",
            phone: "+919876543210",
            company: "ABC Technologies",
            service: "Web Development",
            budget: "₹50,000 – ₹2,00,000",
            source: "Website",
            status: "NEW",
            created_at: new Date().toISOString(),
          },
        ]);
      }
      return Promise.resolve([]);
    },
}));

vi.mock("../src/lib/telegram", () => ({
  notifyNewLead: vi.fn(async () => true),
}));

import { submitEnquiry } from "../src/lib/leadService";

const validInput = {
  customer_name: "Rahul Kumar",
  email: "rahul@example.com",
  phone: "+919876543210",
  company: "ABC Technologies",
  service: "Web Development",
  budget: "₹50,000 – ₹2,00,000",
  source: "Website" as const,
  message: "Need a modern company website with CRM integration.",
};

describe("submitEnquiry — 24h duplicate rule", () => {
  beforeEach(() => {
    state.duplicateRows = [];
    executed.length = 0;
  });

  it("creates a new lead when no matching email/phone exists in the last 24h", async () => {
    const result = await submitEnquiry(validInput);

    expect(result.outcome).toBe("created");
    expect(result.leadNumber).toBe("LD-0001");
    expect(executed.some((q) => /INSERT\s+INTO\s+leads/i.test(q))).toBe(true);
    // The duplicate check must scope to the last 24 hours.
    expect(executed.some((q) => /24 hours/i.test(q))).toBe(true);
  });

  it("updates the existing lead (no INSERT) when the same email was seen within 24h", async () => {
    state.duplicateRows = [{ id: "lead-existing-9", lead_number: "LD-0009" }];

    const result = await submitEnquiry(validInput);

    expect(result.outcome).toBe("updated");
    expect(result.leadId).toBe("lead-existing-9");
    expect(result.leadNumber).toBe("LD-0009");
    expect(executed.some((q) => /UPDATE\s+leads/i.test(q))).toBe(true);
    expect(executed.some((q) => /INSERT\s+INTO\s+leads/i.test(q))).toBe(false);
  });

  it("matches duplicates on phone as well as email (OR condition)", async () => {
    state.duplicateRows = [{ id: "lead-existing-4", lead_number: "LD-0004" }];

    const result = await submitEnquiry({
      ...validInput,
      email: "different-email@example.com", // different email, same phone
    });

    expect(result.outcome).toBe("updated");
    const dupCheck = executed.find((q) => /SELECT[\s\S]*FROM\s+leads/i.test(q));
    expect(dupCheck).toBeDefined();
    expect(dupCheck).toMatch(/email\s*=.*OR\s*phone\s*=/i);
  });
});