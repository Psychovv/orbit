import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PROFILE_STORAGE_KEYS } from "@/features/profile/data/profile.local";

function installBrowser() {
  const store = new Map<string, string>([
    [PROFILE_STORAGE_KEYS.NAME, "Ana"],
    [PROFILE_STORAGE_KEYS.PHOTO, "data:image/png;base64,AAAA"],
    [PROFILE_STORAGE_KEYS.BIO, "bio"],
    ["orbit_sidebar_collapsed", "true"],
  ]);
  const localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  };
  const location = { replace: vi.fn() };
  vi.stubGlobal("window", { localStorage, location });
  return { store, location };
}

async function loadModules() {
  vi.resetModules();
  const { getQueryClient } = await import("./query-client");
  const session = await import("./client-session");
  return { getQueryClient, ...session };
}

describe("client session cleanup", () => {
  beforeEach(() => vi.unstubAllEnvs());
  afterEach(() => vi.unstubAllGlobals());

  it("drops cached queries and the cached profile in cloud mode", async () => {
    vi.stubEnv("NEXT_PUBLIC_DATA_SOURCE", "http");
    const { store } = installBrowser();
    const { getQueryClient, clearClientData } = await loadModules();
    getQueryClient().setQueryData(["tasks", "list", "all"], [{ id: "t1", title: "segredo" }]);

    clearClientData();

    expect(getQueryClient().getQueryData(["tasks", "list", "all"])).toBeUndefined();
    expect(store.has(PROFILE_STORAGE_KEYS.NAME)).toBe(false);
    expect(store.has(PROFILE_STORAGE_KEYS.PHOTO)).toBe(false);
    expect(store.has(PROFILE_STORAGE_KEYS.BIO)).toBe(false);
    expect(store.get("orbit_sidebar_collapsed")).toBe("true");
  });

  it("keeps localStorage in local mode, where it is the database", async () => {
    vi.stubEnv("NEXT_PUBLIC_DATA_SOURCE", "local");
    const { store } = installBrowser();
    const { clearClientData } = await loadModules();

    clearClientData();

    expect(store.get(PROFILE_STORAGE_KEYS.NAME)).toBe("Ana");
  });

  it("leaves to the login page with a full navigation, only once", async () => {
    vi.stubEnv("NEXT_PUBLIC_DATA_SOURCE", "http");
    const { location } = installBrowser();
    const { leaveToLogin, LOGIN_PATH } = await loadModules();

    leaveToLogin();
    leaveToLogin();

    expect(location.replace).toHaveBeenCalledTimes(1);
    expect(location.replace).toHaveBeenCalledWith(LOGIN_PATH);
  });
});
