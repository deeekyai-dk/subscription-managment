/** Subnex "S" mark (folded-ribbon S from the logo work, Figma "Logo / S mark"). */
export function SLogo({ size = 34, color = "#7156D9", className }: { size?: number; color?: string; className?: string }) {
  return (
    <svg width={size} height={(size * 712) / 790} viewBox="0 0 790 712" aria-label="Subnex" role="img" className={className}>
      <path
        d="M64.45 214.51C0 174.24 1.74 157.67 73.16 131.68L434.94 0 671.7 147.94 412.9 242.14c-48.86 17.79-50.05 29.12-5.95 56.68l317.91 198.65c64.45 40.27 62.71 56.84-8.71 82.83L354.37 711.98 117.61 564.04l258.8-94.2c48.86-17.78 50.05-29.12 5.95-56.67Z"
        fill={color}
      />
    </svg>
  );
}

/** Square brand tile with a letter, used for companies and apps without a logo. */
export function LetterTile({
  name,
  size = 32,
  bg = "#171721",
  fg = "#C6FF00",
  radius = 10,
}: {
  name: string;
  size?: number;
  bg?: string;
  fg?: string;
  radius?: number;
}) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center font-semibold"
      style={{ width: size, height: size, background: bg, color: fg, borderRadius: radius, fontSize: size * 0.42 }}
    >
      {(name.trim()[0] ?? "?").toUpperCase()}
    </span>
  );
}

const AVATAR_COLORS = ["#7156D9", "#EC4899", "#0EA5E9", "#F59E0B", "#10B981", "#F97316", "#6366F1"];

export function initials(name: string) {
  const parts = name.replace(/@.*/, "").split(/[\s._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "?") + (parts[1]?.[0] ?? "")).toUpperCase();
}

export function avatarColor(seed: string) {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

export function Avatar({ name, size = 32, ring = true }: { name: string; size?: number; ring?: boolean }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ${ring ? "ring-2 ring-white" : ""}`}
      style={{ width: size, height: size, background: avatarColor(name), fontSize: Math.max(8, size * 0.34) }}
      title={name}
    >
      {initials(name)}
    </span>
  );
}

export function AvatarStack({ names, size = 22, max = 4 }: { names: string[]; size?: number; max?: number }) {
  return (
    <span className="flex -space-x-1.5">
      {names.slice(0, max).map((n, i) => (
        <Avatar key={n + i} name={n} size={size} />
      ))}
    </span>
  );
}
