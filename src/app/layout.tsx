import type { Metadata } from "next";
import { ThemeProvider } from "@/components/ThemeProvider";
import { FloatingThemeSwitcher } from "@/components/GlobalThemeSwitcher";
import "./globals.css";

export const metadata: Metadata = {
  title: "LeadDesk — Centralized Lead Management & CRM",
  description:
    "Capture, track, manage, and convert customer enquiries with LeadDesk CRM.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
    apple: "/favicon.svg",
  },
  openGraph: {
    title: "LeadDesk — Centralized Lead Management & CRM",
    description:
      "Capture, track, manage, and convert customer enquiries with LeadDesk CRM.",
    siteName: "LeadDesk",
    url: "https://leaddeskk.vercel.app/",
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
            __html: `try{var t=localStorage.getItem("leaddesk_theme")==="dark"?"dark":"light";document.documentElement.setAttribute("data-theme",t);if(t==="dark"){document.documentElement.classList.add("dark")}}catch(e){}`,
          }}
        />
      </head>
      <body>
        <ThemeProvider>
          <FloatingThemeSwitcher />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
