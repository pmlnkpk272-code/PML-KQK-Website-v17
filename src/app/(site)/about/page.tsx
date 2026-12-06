import type { Metadata } from "next";
import { AboutView } from "@/components/views/pages-a";
export const metadata: Metadata = { title: "About Us", description: "Who we are, our purpose and identity." };
export default function Page() { return <AboutView />; }
