import type { Metadata } from "next";
import { MembershipView } from "@/components/views/membership";
export const metadata: Metadata = { title: "Membership", description: "Apply for membership and track your application." };
export default function Page() { return <MembershipView />; }
