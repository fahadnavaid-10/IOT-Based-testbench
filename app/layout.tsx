import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "IoT Testbed Platform | Distributed Cloud Operations",
  description: "Enterprise Distributed IoT Testbed & Remote Over-The-Air Node Operations Platform",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#080c14] text-slate-100 antialiased selection:bg-cyan-500/20 selection:text-cyan-300">
        {children}
      </body>
    </html>
  );
}
