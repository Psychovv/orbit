"use client";

import { useEffect, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/shared/ui/toast";
import { getQueryClient } from "@/shared/lib/query-client";
import { z } from "zod";

// A CSP não permite eval. Sem isso o zod testa `new Function` na primeira validação e o
// navegador registra uma violação de CSP (inofensiva, mas polui os relatórios).
z.config({ jitless: true });

/** `nonce` vem da CSP da requisição, para o script de tema do next-themes poder rodar. */
export function Providers({ children, nonce }: { children: ReactNode; nonce?: string }) {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    // Em dev o cache dos chunks atrapalharia o hot reload: tira um SW antigo e não registra.
    if (process.env.NODE_ENV !== "production") {
      void navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => void r.unregister()));
      return;
    }
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  useEffect(() => {
    // Página restaurada do back-forward cache (Voltar depois de sair): recarrega para passar
    // de novo pela checagem de sessão em vez de mostrar dados antigos da memória.
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  return (
    <QueryClientProvider client={getQueryClient()}>
      <ThemeProvider attribute="class" defaultTheme="dark" enableSystem nonce={nonce}>
        {children}
        <Toaster />
      </ThemeProvider>
    </QueryClientProvider>
  );
}
