import { redirect } from "next/navigation";

// Root "/" redirects to login or dashboard — handled by middleware
// This is a fallback just in case
export default function RootPage() {
  redirect("/login");
}
