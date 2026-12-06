import type { Metadata } from "next";
import { Suspense } from "react";
import { MediaView } from "@/components/views/pages-b";
export const metadata: Metadata = { title: "Media Gallery", description: "Photographs, videos, press conferences and party anthems." };
export default function Page() { return <Suspense><MediaView /></Suspense>; }
