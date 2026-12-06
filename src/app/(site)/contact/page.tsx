import type { Metadata } from "next";
import { ContactView } from "@/components/views/pages-b";
export const metadata: Metadata = { title: "Contact Us", description: "Contact the central secretariat." };
export default function Page() { return <ContactView />; }
