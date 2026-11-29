/**
 * Content Security Policy das páginas, com nonce por requisição (montada no `proxy`).
 *
 * - script-src: só scripts com o nonce desta resposta ('strict-dynamic' libera os que eles carregam).
 *   Sem 'unsafe-inline': um script injetado (XSS) não roda.
 * - 'unsafe-eval' só em desenvolvimento (React usa eval para montar stacks de erro).
 * - style-src mantém 'unsafe-inline': animações e o Next usam o atributo `style`, que nonce não cobre.
 *
 * Sem `server-only`: o proxy também usa.
 */

export const NONCE_HEADER = "x-nonce";

/** Nonce imprevisível (128 bits), em base64. */
export function createNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes));
}

export function buildPageCsp(nonce: string, isDev = process.env.NODE_ENV === "development"): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "media-src 'self' blob:",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join("; ");
}

/** Respostas da API são JSON/CSV: nada nelas deve rodar ou ser embutido. */
export const API_CSP = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
