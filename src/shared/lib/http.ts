import { leaveToLogin } from "./client-session";

/** Erro de uma chamada à API, com o status HTTP. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
    this.name = "HttpError";
  }
}

async function errorMessage(res: Response, fallback?: string): Promise<string> {
  const body = (await res.json().catch(() => null)) as { error?: unknown } | null;
  return typeof body?.error === "string" ? body.error : (fallback ?? `HTTP ${res.status}`);
}

/**
 * `fetch` das rotas da API. Resposta 401 (sessão expirada ou revogada) apaga os dados
 * da conta guardados no navegador e manda para o login, em vez de deixá-los na tela.
 * Outros erros viram `HttpError` com a mensagem da API ou `fallback`.
 */
export async function apiFetch(url: string, init?: RequestInit, fallback?: string): Promise<Response> {
  const res = await fetch(url, init);
  if (res.ok) return res;
  if (res.status === 401) leaveToLogin();
  throw new HttpError(res.status, await errorMessage(res, fallback));
}

/** Como `apiFetch`, devolvendo o JSON da resposta (`undefined` em 204). */
export async function fetchJson<T>(url: string, init?: RequestInit, fallback?: string): Promise<T> {
  const res = await apiFetch(url, init, fallback);
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

/** Corpo JSON com o cabeçalho certo. */
export function jsonBody(method: string, body: unknown): RequestInit {
  return { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
}
