import type { Metadata } from "next";
import { Suspense } from "react";
import { NewsView } from "@/components/views/pages-b";
export const metadata: Metadata = { title: "News & Announcements", description: "Latest news, official announcements, press releases and events." };
export default function Page() { return <Suspense><NewsView /></Suspense>; }
