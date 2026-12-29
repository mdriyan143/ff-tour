import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { BottomNav } from "@/components/BottomNav";

export const metadata: Metadata = {
  title: "E SPORTS Hub — Bangladesh Free Fire Esports & Tournament Platform",
  description:
    "Compete in verified Free Fire Solo, Duo, Squad, Clash Squad & Championship tournaments in Bangladesh with live slot booking and instant BDT wallet payouts.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="bn" className="dark" suppressHydrationWarning>
      <head>
        {/* Set the saved theme before the first paint, so light mode does not flash dark */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem("theme")==="light")document.documentElement.classList.add("light")}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-screen bg-obsidian-950 font-sans text-slate-100 antialiased selection:bg-ember-500/30 selection:text-white">
        <Providers>
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <main className="flex-1 pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">{children}</main>
            <div className="hidden md:block">
              <Footer />
            </div>
            <BottomNav />
          </div>
        </Providers>
      </body>
    </html>
  );
}
