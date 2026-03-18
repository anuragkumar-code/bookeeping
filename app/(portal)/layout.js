// Portal Layout
import { AuthProvider } from "@/components/modules/auth/AuthContext";

export const metadata = { title: "Client Portal — BookkeepingOS" };

export default function PortalLayout({ children }) {
  return (
    <AuthProvider>
      <div className="min-h-screen bg-neutral-50">{children}</div>
    </AuthProvider>
  );
}
