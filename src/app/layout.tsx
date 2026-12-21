import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LeadDesk — Centralized Lead Management & CRM",
  description:
    "Capture, track, manage, and convert customer enquiries with LeadDesk CRM.",
  icons: {
    icon: "/logo.jpg",
    apple: "/logo.jpg",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem("leaddesk_theme")==="dark"){document.documentElement.classList.add("dark")}}catch(e){}`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
