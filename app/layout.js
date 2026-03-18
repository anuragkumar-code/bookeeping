import { Inter } from "next/font/google";
import { Toaster } from "react-hot-toast";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata = {
  title: { default: "BookkeepingOS", template: "%s | BookkeepingOS" },
  description: "The Operating System for Bookkeeping Agencies",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans bg-neutral-50 text-neutral-900 antialiased">
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: "#1e293b",
              color: "#f8fafc",
              borderRadius: "10px",
              fontSize: "14px",
              fontFamily: "Inter, sans-serif",
            },
            success: { iconTheme: { primary: "#22c55e", secondary: "#f8fafc" } },
            error:   { iconTheme: { primary: "#f43f5e", secondary: "#f8fafc" } },
          }}
        />
      </body>
    </html>
  );
}
