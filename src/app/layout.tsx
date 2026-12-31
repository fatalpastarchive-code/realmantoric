import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { cn } from "@/lib/utils";
import { ClerkProvider } from "@clerk/nextjs";

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700", "900"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  // Every page names itself, and the tab reads "Mantoric | The magazine".
  title: { default: "Mantoric", template: "Mantoric | %s" },
  description: "A quiet, text-only place for men to talk. No videos, no AI posts, no algorithm.",
};



export const viewport: Viewport = { themeColor: "#030303" };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en" suppressHydrationWarning className="dark">
        <head>
          <script dangerouslySetInnerHTML={{ __html: `
            (function() {
              try {
                var theme = localStorage.getItem("mantoric-theme") || "default";
                document.documentElement.setAttribute("data-theme", theme);
              } catch (e) {}
            })();
          ` }} />
        </head>
        <body
          className={cn(
            inter.variable,
            "min-h-screen bg-background font-inter antialiased text-white selection:bg-white selection:text-black"
          )}
        >
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem={false}
            forcedTheme="dark"
          >
            {children}
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
