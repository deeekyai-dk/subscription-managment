"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {
          /* clipboard blocked: the text is still visible to copy by hand */
        }
      }}
      className="flex shrink-0 items-center gap-1.5 text-[13px] font-semibold text-violet hover:underline"
    >
      {done ? <Icon.Check size={14} /> : <Icon.Copy size={14} />}
      {done ? "Copied" : label}
    </button>
  );
}
