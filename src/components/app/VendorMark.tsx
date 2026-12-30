/* App logos: real images for the brands the Figma uses, brand-colour letter tiles for the rest. */

import { VendorLogo, type Vendor } from "@/components/logos";

/** Brands drawn as real marks (inline SVG in logos.tsx). */
const IMAGES: Record<string, Vendor> = {
  microsoft: "microsoft",
  adobe: "adobe",
  google: "google",
  slack: "slack",
  figma: "figma",
  notion: "notion",
  zoom: "zoom",
  github: "github",
};

const COLORS: Record<string, [string, string]> = {
  zoom: ["#2D8CFF", "#fff"],
  notion: ["#111111", "#fff"],
  jira: ["#0052CC", "#fff"],
  github: ["#181717", "#fff"],
  canva: ["#00C4CC", "#fff"],
  hubspot: ["#FF7A59", "#fff"],
  dropbox: ["#0061FF", "#fff"],
  miro: ["#FFD02F", "#050038"],
  zendesk: ["#03363D", "#fff"],
  "1password": ["#0572EC", "#fff"],
  loom: ["#625DF5", "#fff"],
  salesforce: ["#00A1E0", "#fff"],
  asana: ["#F06A6A", "#fff"],
  trello: ["#0079BF", "#fff"],
  linear: ["#5E6AD2", "#fff"],
  aws: ["#FF9900", "#232F3E"],
  openai: ["#10A37F", "#fff"],
  chatgpt: ["#10A37F", "#fff"],
  atlassian: ["#0052CC", "#fff"],
  intercom: ["#1F8DED", "#fff"],
  mailchimp: ["#FFE01B", "#241C15"],
  shopify: ["#95BF47", "#fff"],
  webflow: ["#4353FF", "#fff"],
  vercel: ["#000000", "#fff"],
  monday: ["#6161FF", "#fff"],
  clickup: ["#7B68EE", "#fff"],
  freshdesk: ["#25C16F", "#fff"],
  zoho: ["#E42527", "#fff"],
};

const FALLBACK: [string, string][] = [
  ["#7156D9", "#fff"],
  ["#0DA699", "#fff"],
  ["#F5902A", "#fff"],
  ["#EC6A9D", "#fff"],
  ["#3F83F8", "#fff"],
];

/** Finds the brand key from a vendor field or the subscription name. */
export function vendorKey(vendor: string | null | undefined, name = "") {
  const v = (vendor || name).toLowerCase();
  const keys = [...Object.keys(IMAGES), ...Object.keys(COLORS)];
  return keys.find((k) => v.includes(k)) ?? (name.toLowerCase().includes("office") || name.toLowerCase().includes("365") ? "microsoft" : null);
}

export function VendorMark({ vendor, name, size = 28 }: { vendor?: string | null; name: string; size?: number }) {
  const key = vendorKey(vendor, name);
  if (key && IMAGES[key]) {
    return (
      <span className="flex shrink-0 items-center justify-center overflow-hidden rounded-[8px] bg-white" style={{ width: size, height: size }}>
        <VendorLogo vendor={IMAGES[key]} size={Math.round(size * 0.72)} />
      </span>
    );
  }
  let [bg, fg] = key ? COLORS[key] : FALLBACK[(name.charCodeAt(0) || 0) % FALLBACK.length];
  if (!bg) [bg, fg] = FALLBACK[0];
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-[8px] font-semibold"
      style={{ width: size, height: size, background: bg, color: fg, fontSize: size * 0.44 }}
      aria-hidden="true"
    >
      {(name.trim()[0] ?? "?").toUpperCase()}
    </span>
  );
}
