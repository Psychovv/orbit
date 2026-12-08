"use client";

import { useSyncExternalStore } from "react";
import { readRaw, writeJson } from "@/shared/lib/local-store";
import { enqueue, parseSeenState, type Celebration, type SeenState, type XpGain } from "../domain/celebrations";
import { JOURNEY_STORAGE_KEYS } from "./journey.keys";

export { JOURNEY_STORAGE_KEYS };

export function readSeen(): SeenState | null {
  return parseSeenState(readRaw(JOURNEY_STORAGE_KEYS.SEEN));
}

export function writeSeen(seen: SeenState): void {
  writeJson(JOURNEY_STORAGE_KEYS.SEEN, seen);
}

export interface HudGain extends XpGain {
  /** Muda a cada ganho para reiniciar a contagem regressiva do aviso. */
  key: number;
}

export type QueuedCelebration = Celebration & {
  /** Reprise pedida na tela de classes (o cartão diz "Ascensão"). */
  replay?: boolean;
  /** Pedido do usuário: começa sem a espera que evita bater com o quasar do dia. */
  immediate?: boolean;
};

interface JourneyUiState {
  queue: QueuedCelebration[];
  gain: HudGain | null;
  /** `null` até a Jornada carregar pela primeira vez. */
  awakened: boolean | null;
}

let state: JourneyUiState = { queue: [], gain: null, awakened: null };
const SERVER_STATE: JourneyUiState = { queue: [], gain: null, awakened: null };
const listeners = new Set<() => void>();

function set(next: Partial<JourneyUiState>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

export function enqueueCelebration(celebration: QueuedCelebration) {
  set({ queue: enqueue(state.queue, celebration) });
}

export function finishCelebration() {
  set({ queue: state.queue.slice(1) });
}

export function pushGain(gain: HudGain) {
  set({ gain });
}

export function setAwakened(awakened: boolean) {
  if (state.awakened !== awakened) set({ awakened });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Estado de interface da Jornada (fila de celebrações, último ganho de XP), fora do React. */
export function useJourneyUiState(): JourneyUiState {
  return useSyncExternalStore(subscribe, () => state, () => SERVER_STATE);
}
