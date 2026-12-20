import { describe, it, expect } from "vitest";
import { escapeCsvSafe } from "../src/lib/csv";

describe("escapeCsvSafe", () => {
  it("neutralizes CSV formula injection prefixes", () => {
    expect(escapeCsvSafe("=CMD('calc')")).toBe("'=CMD('calc')");
    expect(escapeCsvSafe("+1234")).toBe("'+1234");
    expect(escapeCsvSafe("-1234")).toBe("'-1234");
    expect(escapeCsvSafe("@SUM(A1:A2)")).toBe("'@SUM(A1:A2)");
  });

  it("quotes values containing commas or quotes", () => {
    expect(escapeCsvSafe('Acme, "Inc"')).toBe('"Acme, ""Inc"""');
  });
});
