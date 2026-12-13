"use client";

import { useState } from "react";
import { Pause, Play } from "lucide-react";

export function MarqueeToggle() {
  const [paused, setPaused] = useState(false);

  return (
    <button
      type="button"
      aria-pressed={paused}
      aria-label={paused ? "Lanjutkan ticker harga" : "Jeda ticker harga"}
      title={paused ? "Lanjutkan ticker" : "Jeda ticker"}
      onClick={(event) => {
        const root = event.currentTarget.closest(".marquee");
        const next = !paused;
        setPaused(next);
        root?.classList.toggle("is-paused", next);
      }}
      className="relative grid w-10 shrink-0 place-items-center rounded-full text-ivory/55 transition-colors hover:bg-ivory/10 hover:text-ivory focus-visible:text-ivory"
    >
      {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
    </button>
  );
}
