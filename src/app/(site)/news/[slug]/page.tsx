import type { Metadata } from "next";
import { ArticleView } from "@/components/views/pages-b";
export const metadata: Metadata = { title: "News" };
export default function Page() { return <ArticleView />; }
