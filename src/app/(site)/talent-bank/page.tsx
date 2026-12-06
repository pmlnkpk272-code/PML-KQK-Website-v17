import type { Metadata } from "next";
import { TalentBankView } from "@/components/views/pages-c";
export const metadata: Metadata = { title: "Talent Bank", description: "Register your professional expertise with the party." };
export default function Page() { return <TalentBankView />; }
