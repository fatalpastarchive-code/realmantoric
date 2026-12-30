import { Landing } from "@/components/layout/Landing";
import { isWinter } from "@/lib/queries";

// Anyone can open this page, so it is served ready-made and never asks the database per visit.
// The winter switch refreshes it at once; otherwise it is rebuilt at most every ten minutes.
export const revalidate = 600;

export default async function LandingPage() {
  return <Landing winter={await isWinter()} />;
}
