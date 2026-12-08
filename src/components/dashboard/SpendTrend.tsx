"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { SPEND_TREND } from "@/lib/mock";

const PAD_L = 36;
const PAD_R = 36;
const MAX = 7;

function smoothPath(pts: [number, number][]) {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
  }
  return d;
}

/** Spend trend line chart. With `fill`, it grows to the height of its parent. */
export function SpendTrend({ fill = false }: { fill?: boolean }) {
  const [hover, setHover] = useState<number | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 640, h: 150 });

  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      // offsetWidth/Height ignore CSS transforms, so the chart is sized in design pixels.
      const w = el.offsetWidth - 16;
      const h = fill ? el.offsetHeight - 16 : Math.round(w * 0.23);
      if (w > 0 && h > 0) setSize({ w, h: Math.max(90, h) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fill]);

  const { w: W, h: H } = size;
  const step = (W - PAD_L - PAD_R) / (SPEND_TREND.length - 1);
  const yFor = (v: number) => H - 14 - (v / MAX) * (H - 30);
  const pts = SPEND_TREND.map((d, i) => [PAD_L + i * step, yFor(d.value)] as [number, number]);
  const peak = SPEND_TREND.reduce((m, d, i, a) => (d.value > a[m].value ? i : m), 0);
  const last = SPEND_TREND.length - 1;
  const shown = hover ?? peak;

  return (
    <div className={`flex flex-col gap-3 ${fill ? "min-h-0 flex-1" : "mt-2"}`}>
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-violet">SPEND TREND</p>
        <button type="button" className="flex items-center gap-1 rounded-full bg-white/40 px-3 py-1 text-xs">
          6 months <Icon.ChevronDown size={12} />
        </button>
      </div>
      <div
        ref={boxRef}
        className={`rounded-[18px] border border-white/50 bg-gradient-to-b from-white/45 to-[#c6b9f2]/70 p-2 ${fill ? "min-h-0 flex-1" : ""}`}
      >
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="block" onMouseLeave={() => setHover(null)}>
          {[0, 2, 4, 6].map((v) => (
            <text key={v} x={6} y={yFor(v) + 3} fontSize="9" fill="#20202b" opacity="0.7">
              ₹{v}L
            </text>
          ))}
          {pts.map(([x], i) => (
            <line key={i} x1={x} x2={x} y1={10} y2={H - 6} stroke="#fff" strokeOpacity="0.45" />
          ))}
          <path d={smoothPath(pts)} fill="none" stroke="#c6ff00" strokeWidth="2.5" className="animate-draw" style={{ strokeDasharray: 1600 }} />
          {pts.map(([x, y], i) => (
            <g key={i}>
              <rect x={x - step / 2} y={0} width={step} height={H} fill="transparent" onMouseEnter={() => setHover(i)} />
              {(i === shown || i === last) && (
                <circle cx={x} cy={y} r={i === last ? 5 : 3.5} fill={i === last ? "#c6ff00" : "#20202b"} stroke={i === last ? "#8a8a3a" : "none"} />
              )}
            </g>
          ))}
          <text x={pts[shown][0]} y={pts[shown][1] - 10} fontSize="11" fontWeight="600" textAnchor="middle" fill="#20202b">
            ₹{SPEND_TREND[shown].value}L
          </text>
        </svg>
      </div>
      <div className="relative h-4 text-[11px]">
        {SPEND_TREND.map((d, i) => (
          <span
            key={d.month}
            className={`absolute -translate-x-1/2 ${i === shown ? "text-violet" : ""}`}
            style={{ left: pts[i][0] + 8 }}
          >
            {d.month}
          </span>
        ))}
      </div>
    </div>
  );
}
