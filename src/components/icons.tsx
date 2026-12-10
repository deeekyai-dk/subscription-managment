import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Base({ size = 24, children, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const Icon = {
  Shield: (p: IconProps) => (
    <Base {...p}>
      <path d="M12 3 5 6v5c0 4.4 3 8.3 7 10 4-1.7 7-5.6 7-10V6l-7-3Z" />
    </Base>
  ),
  Cash: (p: IconProps) => (
    <Base {...p}>
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M6.5 9.5h.01M17.5 14.5h.01" />
    </Base>
  ),
  Briefcase: (p: IconProps) => (
    <Base {...p}>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18" />
    </Base>
  ),
  Flag: (p: IconProps) => (
    <Base {...p}>
      <path d="M6 21V4M6 4h9l-1.5 4L15 12H6" />
    </Base>
  ),
  Users: (p: IconProps) => (
    <Base {...p}>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5" />
      <path d="M16 5.2a3 3 0 0 1 0 5.6M18 14.4c1.6.7 2.7 2.3 3 4.6" />
    </Base>
  ),
  ArrowRight: (p: IconProps) => (
    <Base {...p}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </Base>
  ),
  ArrowLeft: (p: IconProps) => (
    <Base {...p}>
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </Base>
  ),
  Check: (p: IconProps) => (
    <Base strokeWidth={2.6} {...p}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </Base>
  ),
  Pen: (p: IconProps) => (
    <Base {...p}>
      <path d="M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4" />
    </Base>
  ),
  Clipboard: (p: IconProps) => (
    <Base {...p}>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4h6v2H9zM9 13l2 2 4-4" />
    </Base>
  ),
  Chat: (p: IconProps) => (
    <Base {...p}>
      <path d="M4 12a8 8 0 1 1 4 6.9L4 20l1.1-3.6A7.9 7.9 0 0 1 4 12Z" />
    </Base>
  ),
  Cloud: (p: IconProps) => (
    <Base {...p}>
      <path d="M7 18a4 4 0 0 1-.6-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9H7Z" />
    </Base>
  ),
  Chart: (p: IconProps) => (
    <Base {...p}>
      <path d="M4 20h16M7 16v-4M11 16V8M15 16v-6M19 16V5" />
    </Base>
  ),
  Dots: (p: IconProps) => (
    <Base strokeWidth={3} {...p}>
      <path d="M6 12h.01M12 12h.01M18 12h.01" />
    </Base>
  ),
  Bell: (p: IconProps) => (
    <Base {...p}>
      <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16ZM10 20.5a2 2 0 0 0 4 0" />
    </Base>
  ),
  UserPlus: (p: IconProps) => (
    <Base {...p}>
      <circle cx="10" cy="8" r="3.5" />
      <path d="M3.5 20c.7-3.6 3.3-5.5 6.5-5.5 1.5 0 2.8.4 3.9 1.1M18 13v6M15 16h6" />
    </Base>
  ),
  Pie: (p: IconProps) => (
    <Base {...p}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5V12h8.5" />
    </Base>
  ),
  File: (p: IconProps) => (
    <Base {...p}>
      <path d="M14 3H6v18h12V7l-4-4ZM14 3v4h4M9 12h6M9 16h6" />
    </Base>
  ),
  Alert: (p: IconProps) => (
    <Base {...p}>
      <path d="M12 3.5 2.8 19.5h18.4L12 3.5ZM12 10v4M12 17h.01" />
    </Base>
  ),
  Search: (p: IconProps) => (
    <Base {...p}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4 4" />
    </Base>
  ),
  ChevronDown: (p: IconProps) => (
    <Base {...p}>
      <path d="m6 9 6 6 6-6" />
    </Base>
  ),
  ChevronRight: (p: IconProps) => (
    <Base {...p}>
      <path d="m9 6 6 6-6 6" />
    </Base>
  ),
  Calendar: (p: IconProps) => (
    <Base {...p}>
      <rect x="3.5" y="5" width="17" height="15" rx="2" />
      <path d="M3.5 10h17M8 3v4M16 3v4M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01" />
    </Base>
  ),
  Home: (p: IconProps) => (
    <Base {...p}>
      <rect x="3.5" y="5" width="17" height="14" rx="1.5" />
      <path d="M3.5 9.5h17M3.5 14h17M8 9.5V19" />
    </Base>
  ),
  Ticket: (p: IconProps) => (
    <Base {...p}>
      <path d="M3.5 6h17v4a2 2 0 0 0 0 4v4h-17v-4a2 2 0 0 0 0-4V6ZM9 6v12" />
    </Base>
  ),
  Wallet: (p: IconProps) => (
    <Base {...p}>
      <rect x="3" y="6" width="18" height="13" rx="2" />
      <path d="M3 10h18M15 14.5h2" />
    </Base>
  ),
  Renew: (p: IconProps) => (
    <Base {...p}>
      <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" />
    </Base>
  ),
  List: (p: IconProps) => (
    <Base {...p}>
      <rect x="3.5" y="5" width="17" height="14" rx="1.5" />
      <path d="M3.5 10h17M3.5 14.5h17" />
    </Base>
  ),
  Invoice: (p: IconProps) => (
    <Base {...p}>
      <rect x="5" y="3.5" width="14" height="17" rx="1.5" />
      <path d="M8.5 8h7M8.5 12h7M8.5 16h4" />
    </Base>
  ),
  Report: (p: IconProps) => (
    <Base {...p}>
      <path d="M4 20h16M6 20V10h4v10M10 20V5h4v15M14 20v-7h4v7" />
    </Base>
  ),
  Gear: (p: IconProps) => (
    <Base {...p}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2.8v2.4M12 18.8v2.4M4.2 7.5l2 1.2M17.8 15.3l2 1.2M4.2 16.5l2-1.2M17.8 8.7l2-1.2M7 4.3l1.2 2M15.8 17.7l1.2 2M7 19.7l1.2-2M15.8 6.3 17 4.3" />
      <circle cx="12" cy="12" r="6.5" />
    </Base>
  ),
  Card: (p: IconProps) => (
    <Base {...p}>
      <rect x="3" y="5.5" width="18" height="13" rx="2" />
      <path d="M3 10h18M6.5 15h4" />
    </Base>
  ),
  Rupee: (p: IconProps) => (
    <Base {...p}>
      <path d="M6 4h12M6 9h12M9 4c6 0 6 9 0 9H6l8 7" />
    </Base>
  ),
  Gauge: (p: IconProps) => (
    <Base {...p}>
      <path d="M12 4a8 8 0 1 1-7.4 5" />
    </Base>
  ),
  Plus: (p: IconProps) => (
    <Base {...p}>
      <path d="M12 5v14M5 12h14" />
    </Base>
  ),
  Minus: (p: IconProps) => (
    <Base {...p}>
      <path d="M5 12h14" />
    </Base>
  ),
  ArrowUp: (p: IconProps) => (
    <Base {...p}>
      <path d="M12 19V5M6 11l6-6 6 6" />
    </Base>
  ),
  ArrowDown: (p: IconProps) => (
    <Base {...p}>
      <path d="M12 5v14M6 13l6 6 6-6" />
    </Base>
  ),
  Menu: (p: IconProps) => (
    <Base {...p}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </Base>
  ),
};

/** Icons used by the sign-up and join screens. */
export const AuthIcon = {
  Mail: (p: IconProps) => (
    <Base {...p}>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m4 7 8 6 8-6" />
    </Base>
  ),
  Lock: (p: IconProps) => (
    <Base {...p}>
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </Base>
  ),
  Eye: (p: IconProps) => (
    <Base {...p}>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </Base>
  ),
  EyeOff: (p: IconProps) => (
    <Base {...p}>
      <path d="M10.6 5.6A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-2.6 3.4M6.6 6.6C3.9 8.3 2.5 12 2.5 12S6 18.5 12 18.5c1.9 0 3.5-.6 4.9-1.5M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18" />
    </Base>
  ),
  Link: (p: IconProps) => (
    <Base {...p}>
      <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" />
      <path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" />
    </Base>
  ),
  Key: (p: IconProps) => (
    <Base {...p}>
      <circle cx="8" cy="15" r="4" />
      <path d="m11 12 8.5-8.5M16 7l2.5 2.5M14 9l2 2" />
    </Base>
  ),
  Building: (p: IconProps) => (
    <Base {...p}>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M9 7h.01M15 7h.01M9 11h.01M15 11h.01M9 15h.01M15 15h.01M10 21v-3h4v3" />
    </Base>
  ),
  Clock: (p: IconProps) => (
    <Base {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </Base>
  ),
  Copy: (p: IconProps) => (
    <Base {...p}>
      <rect x="8" y="8" width="12" height="12" rx="2.5" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </Base>
  ),
  Globe: (p: IconProps) => (
    <Base {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z" />
    </Base>
  ),
  X: (p: IconProps) => (
    <Base {...p}>
      <path d="M6 6l12 12M18 6 6 18" />
    </Base>
  ),
};

/** Four-point sparkle used on the onboarding sidebar. */
export function Sparkle({ size = 10, color = "#fff" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 10 10" aria-hidden="true">
      <path d="M5 0c.4 2.6 2.4 4.6 5 5-2.6.4-4.6 2.4-5 5-.4-2.6-2.4-4.6-5-5 2.6-.4 4.6-2.4 5-5Z" fill={color} />
    </svg>
  );
}
