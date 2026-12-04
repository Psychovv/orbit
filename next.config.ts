import type { NextConfig } from "next";
import { API_CSP } from "./src/config/csp";

/** A CSP das páginas leva um nonce por requisição e é montada em `src/proxy.ts`. */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  // O filtro XSS antigo dos navegadores é obsoleto e pode ser explorado; o recomendado é desligá-lo e confiar na CSP.
  { key: "X-XSS-Protection", value: "0" },
  // Força HTTPS por 2 anos (só tem efeito em respostas HTTPS).
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=()" },
];

const nextConfig: NextConfig = {
  headers: async () => [
    { source: "/(.*)", headers: securityHeaders },
    { source: "/api/:path*", headers: [{ key: "Content-Security-Policy", value: API_CSP }] },
    // O navegador precisa sempre buscar o SW novo, senão uma versão com bug fica presa por até 24 h.
    { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }] },
  ],
};

export default nextConfig;
