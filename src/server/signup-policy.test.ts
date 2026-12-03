import { afterEach, describe, expect, it, vi } from "vitest";
import { canSignIn, inviteCodeMatches, isMultiUser } from "./signup-policy";

afterEach(() => vi.unstubAllEnvs());

describe("signup policy", () => {
  it("is personal (owner only) unless AUTH_MULTI_USER is true", () => {
    vi.stubEnv("AUTH_MULTI_USER", "");
    expect(isMultiUser()).toBe(false);
    expect(canSignIn("owner")).toBe(true);
    expect(canSignIn("user-123")).toBe(false);

    vi.stubEnv("AUTH_MULTI_USER", "yes");
    expect(isMultiUser()).toBe(false);

    vi.stubEnv("AUTH_MULTI_USER", " TRUE ");
    expect(isMultiUser()).toBe(true);
    expect(canSignIn("user-123")).toBe(true);
  });

  it("requires the invite code only when one is set", () => {
    vi.stubEnv("SIGNUP_INVITE_CODE", "");
    expect(inviteCodeMatches("")).toBe(true);
    vi.stubEnv("SIGNUP_INVITE_CODE", "orbit-2026");
    expect(inviteCodeMatches(" orbit-2026 ")).toBe(true);
    expect(inviteCodeMatches("orbit")).toBe(false);
  });
});
