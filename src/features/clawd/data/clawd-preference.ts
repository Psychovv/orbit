"use client";

import { useLocalBoolean } from "@/shared/lib/use-local-preference";

/** Preferência só deste navegador, como a barra lateral recolhida. Fica fora do backup. */
export const CLAWD_ENABLED_KEY = "orbit_clawd_enabled";

/** Clawd ligado? Começa ligado; desliga em Configurações › Aparência. */
export function useClawdEnabled() {
  return useLocalBoolean(CLAWD_ENABLED_KEY, true);
}
