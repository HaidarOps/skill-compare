import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { MockBadge } from "./components/mock-badge";
import { REPO_URL } from "./components/setup-needed";
import { Nav } from "./ui/nav";
import { Providers } from "./ui/providers";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Skill Compare",
  description: "Find out which of two skill files does the job better, and what to fix.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Providers>
          <Nav right={<MockBadge />} />
          <div className="flex flex-1 flex-col">{children}</div>
          <footer className="container-page mt-24">
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border py-8 text-sm text-muted-fg">
              <span>Skill Compare · every comparison is blind-judged and saved to the history.</span>
              <a href={REPO_URL} target="_blank" rel="noreferrer" className="caption-mono hover:text-fg">[ Open source on GitHub ]</a>
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
