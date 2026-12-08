"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  enqueueCelebration,
  finishCelebration,
  pushGain,
  readSeen,
  setAwakened,
  useJourneyUiState,
  writeSeen,
  type QueuedCelebration,
} from "../data/journey-store";
import { advanceSeen, celebrationFor, diffXp, snapshotXp, type SeenState } from "../domain/celebrations";
import type { Journey } from "../domain/journey";
import type { RankId } from "../domain/ranks";
import { useJourneyData } from "../hooks/use-journey-data";
import { LevelUpBurst } from "./level-up-burst";
import { RankAscension } from "./rank-ascension";
import { XpGainHud } from "./xp-gain-hud";

interface JourneyContextValue {
  journey: Journey | null;
  /** Já viu o despertar? `null` enquanto carrega. */
  awakened: boolean | null;
  /** Toca o despertar na primeira visita à Jornada. */
  awaken: () => void;
  /** Revê a ascensão de uma classe já alcançada. */
  replay: (rank: RankId) => void;
}

const JourneyContext = createContext<JourneyContextValue | null>(null);

/** Mesmo evento do quasar de "dia completo" (src/shared/effects/quasar-event.tsx). */
const QUASAR_EVENT = "orbit:quasar";
const QUASAR_MS = 9300;
/** Espera antes de celebrar: o quasar do dia completo dispara com 1s de atraso e tem prioridade. */
const START_DELAY_MS = 1400;

function ensureSeen(journey: Journey): SeenState {
  const stored = readSeen();
  if (stored) return stored;
  const fresh: SeenState = { level: journey.level.level, rank: journey.rank.id, awakened: false };
  writeSeen(fresh);
  return fresh;
}

/** Calcula a Jornada uma vez para o app todo e cuida dos avisos de XP e das celebrações. */
export function JourneyProvider({ children }: { children: React.ReactNode }) {
  const journey = useJourneyData();
  const { awakened } = useJourneyUiState();
  const snapshot = useRef<Map<string, number> | null>(null);
  const gainKey = useRef(0);

  useEffect(() => {
    if (!journey) return;
    const level = journey.level.level;
    const stored = readSeen();
    if (!stored) {
      // Primeira vez neste navegador: começa do nível atual, sem celebrar o passado.
      setAwakened(ensureSeen(journey).awakened);
    } else {
      const celebration = celebrationFor(stored, level);
      if (celebration) {
        writeSeen(advanceSeen(stored, level));
        enqueueCelebration(celebration);
      }
      setAwakened(stored.awakened);
    }

    const previous = snapshot.current;
    snapshot.current = snapshotXp(journey.events);
    if (previous) {
      const gain = diffXp(previous, journey.events);
      if (gain) pushGain({ ...gain, key: ++gainKey.current });
    }
  }, [journey]);

  const awaken = useCallback(() => {
    if (!journey) return;
    const seen = ensureSeen(journey);
    if (seen.awakened) return;
    writeSeen({ ...seen, awakened: true });
    setAwakened(true);
    enqueueCelebration({ kind: "awakening", level: journey.level.level, rank: journey.rank.id, immediate: true });
  }, [journey]);

  const replay = useCallback(
    (rank: RankId) => {
      if (!journey) return;
      enqueueCelebration({ kind: "rank", level: journey.level.level, rank, replay: true, immediate: true });
    },
    [journey]
  );

  const value = useMemo(() => ({ journey, awakened, awaken, replay }), [journey, awakened, awaken, replay]);

  return (
    <JourneyContext.Provider value={value}>
      {children}
      {journey && <JourneyOverlays journey={journey} />}
    </JourneyContext.Provider>
  );
}

export function useJourney(): JourneyContextValue {
  const ctx = useContext(JourneyContext);
  if (!ctx) throw new Error("useJourney must be used inside <JourneyProvider>");
  return ctx;
}

function JourneyOverlays({ journey }: { journey: Journey }) {
  const { queue, gain } = useJourneyUiState();
  const current = queue[0] ?? null;
  const [playing, setPlaying] = useState<QueuedCelebration | null>(null);
  const quasarUntil = useRef(0);

  useEffect(() => {
    const onQuasar = () => {
      quasarUntil.current = Date.now() + QUASAR_MS;
    };
    window.addEventListener(QUASAR_EVENT, onQuasar);
    return () => window.removeEventListener(QUASAR_EVENT, onQuasar);
  }, []);

  useEffect(() => {
    if (!current || playing) return;
    let timer = 0;
    const tryStart = () => {
      const busy = quasarUntil.current - Date.now();
      if (busy > 0) {
        timer = window.setTimeout(tryStart, busy + 200);
        return;
      }
      setPlaying(current);
    };
    timer = window.setTimeout(tryStart, current.immediate ? 0 : START_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [current, playing]);

  const done = useCallback(() => {
    setPlaying(null);
    finishCelebration();
  }, []);

  return (
    <>
      <XpGainHud gain={gain} level={journey.level} rank={journey.rank} />
      {playing?.kind === "level" && <LevelUpBurst key={`level-${playing.level}`} level={playing.level} onDone={done} />}
      {playing && playing.kind !== "level" && (
        <RankAscension
          key={`${playing.kind}-${playing.rank}-${playing.level}`}
          rank={playing.rank}
          level={playing.level}
          variant={playing.kind === "awakening" ? "awakening" : playing.replay ? "replay" : "rank"}
          onDone={done}
        />
      )}
    </>
  );
}
