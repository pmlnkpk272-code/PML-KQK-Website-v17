"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** The admin area is not linked anywhere on the site. Typing the admin keyword on any page opens its login. */
export const ADMIN_PATH = "/PML!@dm!n73";
const KEYWORD = "PML!@dm!n73";

export function AdminShortcut() {
  const router = useRouter();
  useEffect(() => {
    let typed = "";
    const onKey = (e: KeyboardEvent) => {
      if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
      typed = (typed + e.key).slice(-KEYWORD.length);
      if (typed === KEYWORD) {
        typed = "";
        router.push(ADMIN_PATH);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);
  return null;
}
