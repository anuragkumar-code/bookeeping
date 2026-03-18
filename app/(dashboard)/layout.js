import { AuthProvider } from "@/components/modules/auth/AuthContext";
import { MainLayout } from "@/components/layout/Sidebar";

export default function DashboardLayout({ children }) {
  return (
    <AuthProvider>
      <MainLayout>{children}</MainLayout>
    </AuthProvider>
  );
}
