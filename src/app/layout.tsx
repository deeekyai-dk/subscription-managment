import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Subnex — Subscription management for growing companies",
  description:
    "Track every software subscription, licence and renewal across your company.",
};

const AUTH_ZOOM = `(function(){function f(){var w=innerWidth,h=innerHeight,z=w<1024?1:Math.max(0.7,Math.min(1,w/1200,h/720));document.documentElement.style.setProperty("--az",String(z))}f();addEventListener("resize",f)})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${poppins.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        {/* Sign-up and onboarding are drawn for a 1200×720 window or larger. On smaller or zoomed-in laptop
            screens, --az scales them down (never below 70%) so the whole screen fits without scrolling. */}
        <script dangerouslySetInnerHTML={{ __html: AUTH_ZOOM }} />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
