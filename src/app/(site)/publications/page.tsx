import type { Metadata } from "next";
import { PublicationsView } from "@/components/views/pages-c";
export const metadata: Metadata = { title: "Publications", description: "Newsletters, reports and documents." };
export default function Page() { return <PublicationsView />; }
