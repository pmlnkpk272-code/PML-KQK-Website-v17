import type { Metadata } from "next";
import { WingsView } from "@/components/views/organisation";
export const metadata: Metadata = { title: "Party Wings", description: "Women, youth, lawyers, labour, ulema & mashaikh, medical, kisan, students, minorities, human rights, traders, social service and cultural wings." };
export default function Page() { return <WingsView />; }
