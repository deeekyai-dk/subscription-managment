"use client";

import { useEffect, useId, useRef, useState } from "react";
import { inrShort } from "@/lib/data";

/** Smooth spend line with area fill and a highlighted point (Figma "Spend trend"). */
export function SpendChart({ points, height = 120, fill = false }: { points: { label: string; value: number }[]; height?: number; fill?: boolean }) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    if (!fill || !box.current) return;
    const el = box.current;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [fill]);
  const empty = points.every((p) => !p.value);
  const max = Math.max(1, ...points.map((p) => p.value));
  const top = niceMax(max);
  const peak = points.reduce((b, p, i) => (p.value > points[b].value ? i : b), 0);
  const [hover, setHover] = useState<number | null>(null);
  const sel = hover ?? peak;
  const W = fill && size ? Math.max(200, size.w) : 640;
  const H = fill && size ? Math.max(20, size.h - 26) : height;
  const padL = 38;
  const padR = 12;
  const x = (i: number) => padL + (i / Math.max(1, points.length - 1)) * (W - padL - padR);
  const y = (v: number) => 8 + (1 - v / top) * (H - 16);
  const pts = points.map((p, i) => [x(i), y(p.value)] as const);
  const d = pts.reduce((acc, [px, py], i) => {
    if (i === 0) return `M${px},${py}`;
    const [qx, qy] = pts[i - 1];
    const cx = (qx + px) / 2;
    return `${acc} C${cx},${qy} ${cx},${py} ${px},${py}`;
  }, "");
  const area = `${d} L${pts.at(-1)![0]},${H} L${pts[0][0]},${H} Z`;

  return (
    <div ref={box} className={fill ? "relative min-h-0 w-full flex-1" : "w-full"}>
      <svg viewBox={`0 0 ${W} ${H + 26}`} className={fill ? "absolute inset-0 size-full" : "w-full"} role="img" aria-label={`Spend trend: ${points.map((p) => `${p.label} ${inrShort(p.value)}`).join(", ")}`}>
        <defs>
          <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#7156D9" stopOpacity="0.22" />
            <stop offset="1" stopColor="#7156D9" stopOpacity="0" />
          </linearGradient>
        </defs>
        {(empty ? [0] : [0, 0.5, 1]).map((f) => (
          <g key={f}>
            <line x1={padL} x2={W - padR} y1={y(top * f)} y2={y(top * f)} stroke="var(--color-ink)" strokeOpacity="0.08" />
            <text x={0} y={y(top * f) + 4} fontSize="11" fill="var(--color-muted)">
              {inrShort(top * f)}
            </text>
          </g>
        ))}
        <path d={area} fill={`url(#${id})`} />
        <path d={d} pathLength={1} fill="none" stroke="#7156D9" strokeWidth="2.2" strokeLinecap="round" className="animate-draw" />
        {(!empty || hover !== null) && (
        <>
        <line x1={pts[sel][0]} x2={pts[sel][0]} y1={pts[sel][1]} y2={H} stroke="#7156D9" strokeOpacity="0.5" />
        <circle cx={pts[sel][0]} cy={pts[sel][1]} r="5" fill="#C6FF00" stroke="#7156D9" strokeWidth="2" />
        <g transform={`translate(${Math.min(W - 60, pts[sel][0] + 8)},${Math.max(0, pts[sel][1] - 22)})`}>
          <rect width="52" height="20" rx="6" fill="#1E1A2E" />
          <text x="26" y="14" textAnchor="middle" fontSize="11" fontWeight="600" fill="#fff">
            {inrShort(points[sel].value)}
          </text>
        </g>
        </>
        )}
        {points.map((p, i) => (
          <g key={p.label + i}>
            <text x={x(i)} y={H + 20} textAnchor="middle" fontSize="12" fill={i === sel && !empty ? "#7156D9" : "#6B6585"} fontWeight={i === sel && !empty ? 600 : 400}>
              {p.label}
            </text>
            <rect
              x={x(i) - (W - padL) / points.length / 2}
              y={0}
              width={(W - padL) / points.length}
              height={H + 26}
              fill="transparent"
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            />
          </g>
        ))}
      </svg>
    </div>
  );
}

function niceMax(v: number) {
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 3 ? 3 : n <= 5 ? 5 : 10;
  return step * pow;
}
