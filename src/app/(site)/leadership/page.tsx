import type { Metadata } from "next";
import { LeadershipView } from "@/components/views/organisation";
export const metadata: Metadata = { title: "Leadership", description: "Party President, central office-bearers and the party's provincial, divisional, district, tehsil and union council bodies." };
export default function Page() { return <LeadershipView />; }
