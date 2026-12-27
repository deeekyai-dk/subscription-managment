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

const AUTH_ZOOM = `(function(){function f(){var w=innerWidth,h=innerHeight,z=w<1024?1:Math.max(0.7,Math.min(1,w/1200,h/720));var r=document.documentElement.style;r.setProperty("--az",String(z));r.setProperty("--appz",String(w<1024?1:Math.max(0.7,Math.min(1,w/1366,h/1000))))}f();addEventListener("resize",f)})();`;

/** Applies the saved light/dark choice before first paint so there is no flash. */
const THEME = `(function(){try{var t=localStorage.getItem("subnex.theme")||"light";var d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d)}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${poppins.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        {/* Sign-up and onboarding are drawn for a 1200×720 window or larger, the app for 1366×900. On smaller or
            zoomed-in laptop screens, --az and --appz scale them down (never below 70%) so screens fit without scrolling. */}
        <script dangerouslySetInnerHTML={{ __html: AUTH_ZOOM }} />
        <script dangerouslySetInnerHTML={{ __html: THEME }} />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
