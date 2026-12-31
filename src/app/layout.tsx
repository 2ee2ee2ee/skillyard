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
  title: { default: `${SITE_NAME}: agent skills you can look over first`, template: `%s | ${SITE_NAME}` },
  description:
    "A directory of free skills for AI agents. Every one shows its license, its source and what it can touch before you install it.",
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
