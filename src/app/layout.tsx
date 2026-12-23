import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource/dela-gothic-one/latin.css";
import "./globals.css";
import { DemoNotice } from "@/components/demo-notice";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SITE_NAME } from "@/data/reference";

export const metadata: Metadata = {
  title: { default: `${SITE_NAME}: a demo directory of agent skills`, template: `%s | ${SITE_NAME}` },
  description:
    "A demo of a directory for AI agent skills, on invented data. Every skill shows its license and permissions before the install step.",
};

export const viewport: Viewport = { themeColor: "#10333a", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="btn btn-main fixed top-2 left-2 z-20 -translate-y-20 focus:translate-y-0"
        >
          Skip to content
        </a>
        <DemoNotice />
        <SiteHeader />
        <main id="main" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
