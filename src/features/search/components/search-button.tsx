"use client";

import { Search } from "lucide-react";
import { useCommandPalette } from "./command-palette-provider";

/** Botão do cabeçalho que abre a paleta, com o atalho visível no desktop. */
export function SearchButton() {
  const { open } = useCommandPalette();
  return (
    <button
      type="button"
      onClick={open}
      aria-label="Buscar (Ctrl+K)"
      className="flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-200 bg-white/60 p-2 text-zinc-500 transition-colors hover:border-brand/40 hover:text-zinc-800 sm:px-3 sm:py-1.5 dark:border-zinc-800 dark:bg-zinc-900/40 dark:text-zinc-400 dark:hover:text-zinc-100"
    >
      <Search className="h-4 w-4" />
      <span className="hidden text-xs lg:inline">Buscar</span>
      <kbd className="hidden rounded border border-zinc-200 px-1 text-[10px] font-mono lg:inline dark:border-zinc-700">
        Ctrl K
      </kbd>
    </button>
  );
}
