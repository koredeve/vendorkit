import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VendorKit — WhatsApp Business Tools",
  description: "Generate professional WhatsApp replies and receipts for your business in seconds.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#f0fdf4" }}>{children}</body>
    </html>
  );
}
