import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HL Internal Finance",
  description: "Sistem Manajemen Penjualan & Piutang HL",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
