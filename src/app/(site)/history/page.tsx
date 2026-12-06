import type { Metadata } from "next";
import { HistoryView } from "@/components/views/pages-a";
export const metadata: Metadata = { title: "History", description: "The historical journey and milestones of the party." };
export default function Page() { return <HistoryView />; }
