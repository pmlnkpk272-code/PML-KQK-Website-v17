import type { Metadata } from "next";
import { SocialView } from "@/components/views/pages-b";
export const metadata: Metadata = { title: "Social Media", description: "Official Facebook, X, YouTube and WhatsApp channels." };
export default function Page() { return <SocialView />; }
