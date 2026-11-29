import { QueryClient } from "@tanstack/react-query";

let browserQueryClient: QueryClient | undefined;

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000 },
    },
  });
}

/** No servidor, um cliente por requisição; no navegador, um só para a aba inteira. */
export function getQueryClient(): QueryClient {
  if (typeof window === "undefined") return makeQueryClient();
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}

/** Cliente já criado nesta aba, sem criar um novo. */
export function peekBrowserQueryClient(): QueryClient | undefined {
  return browserQueryClient;
}
