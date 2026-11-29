import { describe, expect, it } from "vitest";
import { buildPageCsp, createNonce } from "./csp";

describe("page CSP", () => {
  it("creates a fresh 128-bit nonce each time", () => {
    const a = createNonce();
    const b = createNonce();
    expect(a).not.toBe(b);
    expect(atob(a)).toHaveLength(16);
  });

  it("allows only nonced scripts in production", () => {
    const csp = buildPageCsp("abc123", false);
    const scriptSrc = csp.split("; ").find((d) => d.startsWith("script-src"));
    expect(scriptSrc).toBe("script-src 'self' 'nonce-abc123' 'strict-dynamic'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
  });

  it("adds unsafe-eval only in development", () => {
    expect(buildPageCsp("n", true)).toContain("'unsafe-eval'");
    expect(buildPageCsp("n", false)).not.toContain("'unsafe-eval'");
  });
});
