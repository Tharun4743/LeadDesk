import { describe, it, expect } from "vitest";
import { renderEmailTemplate } from "../src/lib/templates";

describe("renderEmailTemplate", () => {
  it("escapes HTML in untrusted variables", () => {
    const out = renderEmailTemplate("<p>Hi {{customer_name}}</p>", {
      customer_name: '<script>alert("xss")</script>',
    });
    expect(out).toBe("<p>Hi &lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;</p>");
  });
});
