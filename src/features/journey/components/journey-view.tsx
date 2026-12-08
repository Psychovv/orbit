"use client";

import React, { useEffect } from "react";
import { ViewSkeleton } from "@/shared/ui/view-skeleton";
import { AchievementsGrid } from "./achievements-grid";
import { DailyQuestPanel } from "./daily-quest-panel";
import { HowItWorks } from "./how-it-works";
import { JourneyHero } from "./journey-hero";
import { useJourney } from "./journey-provider";
import { RankLadder } from "./rank-ladder";
import { RecentActivity } from "./recent-activity";
import { XpBreakdown } from "./xp-breakdown";

/** Página da Jornada: classe, missão diária, de onde vem o XP, classes, conquistas e regras. */
export function JourneyView() {
  const { journey, awakened, awaken, replay } = useJourney();

  // Primeira visita: o Sistema desperta com a animação da classe atual.
  useEffect(() => {
    if (journey && awakened === false) awaken();
  }, [journey, awakened, awaken]);

  if (!journey) return <ViewSkeleton />;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <JourneyHero journey={journey} />
      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <DailyQuestPanel quest={journey.quest} />
        <XpBreakdown journey={journey} />
      </div>
      <RankLadder current={journey.rank.id} level={journey.level.level} onReplay={replay} />
      <AchievementsGrid achievements={journey.achievements} />
      <div className="grid gap-6 lg:grid-cols-2">
        <RecentActivity events={journey.events} />
        <HowItWorks />
      </div>
    </div>
  );
}
