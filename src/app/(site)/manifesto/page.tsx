import type { Metadata } from "next";
import { ManifestoView } from "@/components/views/pages-c";
export const metadata: Metadata = { title: "Manifesto", description: "The party's policy priorities." };
export default function Page() { return <ManifestoView />; }
