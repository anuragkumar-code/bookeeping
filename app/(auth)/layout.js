import { AuthProvider } from "@/components/modules/auth/AuthContext";

export default function AuthLayout({ children }) {
  return <AuthProvider>{children}</AuthProvider>;
}
