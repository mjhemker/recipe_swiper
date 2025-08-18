import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Providers from "./providers";
import Link from "next/link";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Swipeable Recipe Finder",
  description: "Discover recipes fast with swipe gestures.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <Providers>
          <header className="sticky top-0 z-40 bg-white/80 dark:bg-black/50 backdrop-blur border-b border-black/10 dark:border-white/10">
            <nav className="mx-auto max-w-screen-md px-4 h-14 flex items-center justify-between">
              <Link href="/" className="font-semibold">
                🍳 Swipe Recipes
              </Link>
              <div className="flex items-center gap-4 text-sm">
                <Link href="/favorites" className="hover:underline">
                  Favorites
                </Link>
              </div>
            </nav>
          </header>
          <main className="mx-auto max-w-screen-md px-4 py-4">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
