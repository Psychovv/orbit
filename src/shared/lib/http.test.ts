import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const leaveToLogin = vi.fn();
vi.mock("./client-session", () => ({ leaveToLogin: () => leaveToLogin() }));

const { apiFetch, fetchJson, HttpError } = await import("./http");

function respond(status: number, body?: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(body === undefined ? null : JSON.stringify(body), { status }))
  );
}

describe("api fetch helpers", () => {
  beforeEach(() => leaveToLogin.mockClear());
  afterEach(() => vi.unstubAllGlobals());

  it("returns parsed JSON on success and undefined on 204", async () => {
    respond(200, [{ id: "t1" }]);
    expect(await fetchJson("/api/tasks/crud")).toEqual([{ id: "t1" }]);
    respond(204);
    expect(await fetchJson("/api/tasks/crud/t1")).toBeUndefined();
  });

  it("wipes the session and goes to login on 401", async () => {
    respond(401, { error: "Não autorizado." });
    await expect(apiFetch("/api/tasks/crud")).rejects.toMatchObject({ status: 401 });
    expect(leaveToLogin).toHaveBeenCalledTimes(1);
  });

  it("throws the API message on other errors without leaving", async () => {
    respond(404, { error: "Categoria não encontrada" });
    const error = await apiFetch("/api/tasks/categories/x").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(HttpError);
    expect((error as Error).message).toBe("Categoria não encontrada");
    expect(leaveToLogin).not.toHaveBeenCalled();
  });

  it("uses the fallback message when the body has no error", async () => {
    respond(500);
    await expect(fetchJson("/api/profile", undefined, "Falha ao carregar o perfil")).rejects.toThrow(
      "Falha ao carregar o perfil"
    );
  });
});
