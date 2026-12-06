import type { Metadata } from "next";
import { ConstitutionView } from "@/components/views/pages-c";
export const metadata: Metadata = { title: "Party Constitution", description: "Aims, membership and organisational structure." };
export default function Page() { return <ConstitutionView />; }
