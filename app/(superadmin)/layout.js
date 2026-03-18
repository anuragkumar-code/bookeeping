import { AuthProvider } from "@/components/modules/auth/AuthContext";
import { Sidebar } from "@/components/layout/Sidebar";

export const metadata = { title: "SuperAdmin — BookkeepingOS" };

export default function SuperAdminLayout({ children }) {
  return (
    <AuthProvider>
      <div className="min-h-screen flex">
        <Sidebar />
        <main className="flex-1 overflow-y-auto" style={{ marginLeft: "260px" }}>
          {children}
        </main>
      </div>
    </AuthProvider>
  );
}

