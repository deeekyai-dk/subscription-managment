"use client";

import { useLayoutEffect, useState } from "react";

/** Figma frame size the onboarding is designed at. */
const DESIGN_W = 1440;
/** Height the canvas is fitted to (Figma frame is 1024; content fits in 1000). */
const DESIGN_H = 1000;
const MIN_DESIGN_W = 1280;
const MIN_SCALE = 0.6;
const MAX_SCALE = 1.4;
/** Below this viewport width the stacked mobile layout is used instead. */
export const DESKTOP_MIN_VW = 1000;

/**
 * Renders children on a fixed design-sized canvas (1440×1024, like the Figma frame)
 * and scales it to fit the window, so every step fits without scrolling and keeps
 * Figma's proportions on any desktop screen.
 */
export function FitStage({
  children,
  mobile,
  designH = DESIGN_H,
  minDesignW = MIN_DESIGN_W,
}: {
  children: React.ReactNode;
  mobile: React.ReactNode;
  /** Canvas height the window is fitted to. */
  designH?: number;
  /** Narrowest canvas width before the canvas is scaled down to fit the window width. */
  minDesignW?: number;
}) {
  const [box, setBox] = useState<{ s: number; w: number; h: number } | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  useLayoutEffect(() => {
    function measure() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (vw < DESKTOP_MIN_VW) {
        setIsMobile(true);
        return;
      }
      setIsMobile(false);
      const s = Math.min(MAX_SCALE, Math.max(MIN_SCALE, Math.min(vh / designH, vw / minDesignW)));
      const w = vw / s;
      const h = Math.max(designH, vh / s);
      setBox({ s, w, h });
    }
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [designH, minDesignW]);

  if (isMobile) return <>{mobile}</>;

  return (
    <div
      className="h-screen w-screen overflow-clip bg-lavender"
      // The scaled canvas is wider than the window in layout terms; never let focus or
      // scrollIntoView shift it sideways (that hid the left panel).
      onScroll={(e) => e.currentTarget.scrollTo(0, 0)}
    >
      <div
        className="origin-top-left"
        style={
          box
            ? {
                width: box.w,
                height: box.h,
                transform: `scale(${box.s})`,
              }
            : { width: DESIGN_W, height: 1024, visibility: "hidden" }
        }
      >
        {children}
      </div>
    </div>
  );
}
