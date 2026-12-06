import type { Metadata } from "next";
import { VisionView } from "@/components/views/pages-a";
export const metadata: Metadata = { title: "Vision & Mission", description: "Our vision, mission, ideology, principles and public welfare objectives." };
export default function Page() { return <VisionView />; }
