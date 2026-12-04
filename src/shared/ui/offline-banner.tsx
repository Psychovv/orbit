"use client";

import { AnimatePresence, motion } from "motion/react";
import { WifiOff } from "lucide-react";
import { useOnlineStatus } from "@/shared/lib/use-online-status";
import { dataSource } from "@/config/data-source";

/** Faixa no topo quando a rede cai. No modo local tudo continua funcionando, então o texto muda. */
export function OfflineBanner() {
  const online = useOnlineStatus();
  const message =
    dataSource === "local"
      ? "Sem conexão. Seus dados ficam neste navegador; a Orbit AI volta com a internet."
      : "Sem conexão. Mudanças podem não ser salvas até a internet voltar.";

  return (
    <AnimatePresence>
      {!online && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="relative z-30 overflow-hidden border-b border-amber-500/30 bg-amber-500/15 text-amber-900 dark:text-amber-200"
        >
          <p className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-2 text-xs font-medium sm:px-6 lg:px-8">
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            {message}
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
