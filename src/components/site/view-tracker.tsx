"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { recordView } from "@/lib/analytics/views";

/** Counts a page view each time a public page is opened (admin pages are not counted). */
export function ViewTracker() {
  const pathname = usePathname();
  useEffect(() => { if (pathname) recordView(pathname); }, [pathname]);
  return null;
}
