/** Simplified brand marks for the vendors shown in mock data. */
export type Vendor = "microsoft" | "adobe" | "google" | "slack" | "figma" | "notion" | "zoom" | "github";

export function VendorLogo({ vendor, size = 24 }: { vendor: Vendor; size?: number }) {
  const s = { width: size, height: size };
  switch (vendor) {
    case "microsoft":
      return (
        <svg {...s} viewBox="0 0 24 24" aria-label="Microsoft">
          <rect x="1" y="1" width="10.5" height="10.5" fill="#F25022" />
          <rect x="12.5" y="1" width="10.5" height="10.5" fill="#7FBA00" />
          <rect x="1" y="12.5" width="10.5" height="10.5" fill="#00A4EF" />
          <rect x="12.5" y="12.5" width="10.5" height="10.5" fill="#FFB900" />
        </svg>
      );
    case "adobe":
      return (
        <svg {...s} viewBox="0 0 24 24" aria-label="Adobe">
          <rect width="24" height="24" rx="4" fill="#E1251B" />
          <path d="M9.6 5H5v14l4.6-14ZM14.4 5H19v14L14.4 5ZM12 9.8 15 19h-2l-.9-2.6H9.9L12 9.8Z" fill="#fff" />
        </svg>
      );
    case "google":
      return (
        <svg {...s} viewBox="0 0 24 24" aria-label="Google">
          <path d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3Z" fill="#4285F4" />
          <path d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22Z" fill="#34A853" />
          <path d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2L6.4 14Z" fill="#FBBC05" />
          <path d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10c.8-2.3 3-4.1 5.6-4.1Z" fill="#EA4335" />
        </svg>
      );
    case "slack":
      return (
        <svg {...s} viewBox="0 0 24 24" aria-label="Slack">
          <rect x="9.5" y="2" width="3.2" height="8.5" rx="1.6" fill="#36C5F0" />
          <rect x="2" y="11.3" width="8.5" height="3.2" rx="1.6" fill="#E01E5A" />
          <rect x="11.3" y="13.5" width="3.2" height="8.5" rx="1.6" fill="#ECB22E" />
          <rect x="13.5" y="9.5" width="8.5" height="3.2" rx="1.6" fill="#2EB67D" />
          <circle cx="7.9" cy="8.9" r="1.6" fill="#36C5F0" />
          <circle cx="8.9" cy="16.1" r="1.6" fill="#E01E5A" />
          <circle cx="16.1" cy="15.1" r="1.6" fill="#ECB22E" />
          <circle cx="15.1" cy="7.9" r="1.6" fill="#2EB67D" />
        </svg>
      );
    case "figma":
      return (
        <svg {...s} viewBox="0 0 24 24" aria-label="Figma">
          <path d="M8.5 2h3.5v6.7H8.5a3.35 3.35 0 0 1 0-6.7Z" fill="#F24E1E" />
          <path d="M12 2h3.5a3.35 3.35 0 0 1 0 6.7H12V2Z" fill="#FF7262" />
          <path d="M8.5 8.7H12v6.6H8.5a3.3 3.3 0 0 1 0-6.6Z" fill="#A259FF" />
          <circle cx="15.5" cy="12" r="3.35" fill="#1ABCFE" />
          <path d="M8.5 15.3H12v3.35a3.35 3.35 0 1 1-3.5-3.35Z" fill="#0ACF83" />
        </svg>
      );
    case "notion":
      return (
        <svg {...s} viewBox="0 0 24 24" aria-label="Notion">
          <rect x="2" y="2" width="20" height="20" rx="4" fill="#fff" stroke="#20202b" strokeWidth="1.6" />
          <path d="M8 17V7l8 10V7" stroke="#20202b" strokeWidth="2" fill="none" />
        </svg>
      );
    case "zoom":
      return (
        <svg {...s} viewBox="0 0 24 24" aria-label="Zoom">
          <rect width="24" height="24" rx="6" fill="#2D8CFF" />
          <rect x="5" y="8" width="9.5" height="8" rx="2" fill="#fff" />
          <path d="m15.5 11 3.5-2.5v7L15.5 13Z" fill="#fff" />
        </svg>
      );
    case "github":
      return (
        <svg {...s} viewBox="0 0 24 24" aria-label="GitHub">
          <circle cx="12" cy="12" r="11" fill="#20202b" />
          <path d="M9.5 19v-2.4c-2.5.5-3-1.1-3-1.1-.4-1-1-1.3-1-1.3-.8-.6.1-.6.1-.6.9.1 1.4 1 1.4 1 .8 1.4 2.1 1 2.6.7.1-.6.3-1 .6-1.2-2-.2-4.1-1-4.1-4.5 0-1 .4-1.8 1-2.4-.1-.3-.4-1.2.1-2.5 0 0 .8-.3 2.5 1a8.6 8.6 0 0 1 4.6 0c1.7-1.3 2.5-1 2.5-1 .5 1.3.2 2.2.1 2.5.6.6 1 1.4 1 2.4 0 3.5-2.1 4.3-4.1 4.5.3.3.6.8.6 1.6V19" fill="#fff" />
        </svg>
      );
  }
}
