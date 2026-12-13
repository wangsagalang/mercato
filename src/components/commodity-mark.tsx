import { cn } from "@/lib/utils";

const motifs: Record<string, { bg: string; fg: string; path: React.ReactNode }> = {
  "beras-serealia": {
    bg: "#f3e6c9",
    fg: "#8a5a1c",
    path: (
      <>
        <path d="M12 21V6" />
        <path d="M12 11c-3 0-5-1.8-5-4.5C10 6.5 12 8.3 12 11Z" />
        <path d="M12 15c3 0 5-1.8 5-4.5C14 10.5 12 12.3 12 15Z" />
        <path d="M12 7c2.2 0 3.8-1.4 3.8-3.5C13.1 3.5 12 4.9 12 7Z" />
      </>
    ),
  },
  sayuran: {
    bg: "#efe8cf",
    fg: "#6b6b1f",
    path: (
      <>
        <path d="M4.5 19.5C4.5 10.5 10 5 19.5 4.5 19.5 14 14 19.5 4.5 19.5Z" />
        <path d="M5 19c3.5-5.5 7-9 13-12" />
      </>
    ),
  },
  "buah-buahan": {
    bg: "#fbe0c6",
    fg: "#b45309",
    path: (
      <>
        <circle cx="9" cy="13.5" r="5" />
        <circle cx="16" cy="14.5" r="4" />
        <path d="M12 8c0-2.5 1.5-4 4-4.5-.2 2.6-1.6 4-4 4.5Z" />
      </>
    ),
  },
  daging: {
    bg: "#f5d9cf",
    fg: "#9a2c1a",
    path: (
      <>
        <path d="M4.5 10.5A5.5 5.5 0 0 1 10 5h5a5.5 5.5 0 0 1 5.5 5.5v3A5.5 5.5 0 0 1 15 19H10a5.5 5.5 0 0 1-5.5-5.5v-3Z" />
        <circle cx="12" cy="12" r="2.2" />
      </>
    ),
  },
  "ikan-hasil-laut": {
    bg: "#efe0cc",
    fg: "#7a4a2a",
    path: (
      <>
        <path d="M3 12c3.8-4.6 8.8-5.6 13.4-2.9L20 6l-1 6 1 6-3.6-3.1C11.8 17.6 6.8 16.6 3 12Z" />
        <circle cx="8" cy="11" r="0.9" fill="currentColor" stroke="none" />
      </>
    ),
  },
  "telur-susu": {
    bg: "#f8ecc9",
    fg: "#8a6410",
    path: (
      <>
        <path d="M12 3c3.3 0 6 5.4 6 9.5A6 6 0 0 1 6 12.5C6 8.4 8.7 3 12 3Z" />
        <path d="M9 12.5c0 1.7 1.2 3 3 3.4" />
      </>
    ),
  },
  "minyak-bahan-pangan": {
    bg: "#f5e8c4",
    fg: "#836016",
    path: (
      <>
        <path d="M12 3c4 5 6.5 8.2 6.5 11.2A6.5 6.5 0 0 1 5.5 14.2C5.5 11.2 8 8 12 3Z" />
        <path d="M9 14.5c0 1.6 1.1 2.8 2.8 3" />
      </>
    ),
  },
  "bumbu-rempah": {
    bg: "#f6ddc9",
    fg: "#96431a",
    path: (
      <>
        <path d="M12 3.5 14 9l5.5-1.5L16 12l3.5 4.5L14 15l-2 5.5L10 15l-5.5 1.5L8 12 4.5 7.5 10 9l2-5.5Z" />
        <circle cx="12" cy="12" r="1.6" />
      </>
    ),
  },
  "komoditas-perkebunan": {
    bg: "#ecdcc4",
    fg: "#6f3d15",
    path: (
      <>
        <ellipse cx="12" cy="12" rx="5" ry="8" transform="rotate(28 12 12)" />
        <path d="M8.6 15.7c2.7-2.7 4.4-6 4.9-9.4" />
      </>
    ),
  },
};

export function CommodityMark({
  category,
  size = "md",
  className,
}: {
  category: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const motif = motifs[category] ?? motifs["beras-serealia"];
  const sizes = {
    sm: "h-8 w-8",
    md: "h-11 w-11",
    lg: "h-16 w-16",
    xl: "h-24 w-24",
  } as const;
  const padding = size === "sm" ? "p-1.5" : size === "xl" ? "p-5" : "p-2.5";

  return (
    <span
      className={cn("commodity-mark inline-grid shrink-0 place-items-center rounded-[2px] ring-1 ring-ink/[0.06]", sizes[size], padding, className)}
      style={{ backgroundColor: motif.bg, color: motif.fg }}
      aria-hidden
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" className="h-full w-full">
        {motif.path}
      </svg>
    </span>
  );
}
