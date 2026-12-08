import type { Metadata } from "next";
import { JourneyView } from "@/features/journey/components/journey-view";

export const metadata: Metadata = { title: "Jornada" };

export default function JourneyPage() {
  return <JourneyView />;
}
