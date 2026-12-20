import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LeadDesk — Lead Manager",
  description: "A small lead manager: capture enquiries, track them, export them.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
