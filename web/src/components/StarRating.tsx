"use client";

import { useState } from "react";

// Click-to-rate stars (1 to 5). Real radio buttons underneath, so it works with the keyboard and the form can require a choice.
export default function StarRating({ name = "rating", defaultValue = 0, required = false, size = 26 }: { name?: string; defaultValue?: number; required?: boolean; size?: number }) {
  const [value, setValue] = useState(defaultValue);
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <fieldset className="m-0 inline-flex items-center gap-0.5 border-0 p-0" onMouseLeave={() => setHover(0)}>
      <legend className="sr-only">Star rating, 1 to 5</legend>
      {[1, 2, 3, 4, 5].map((n) => (
        <label key={n} className="cursor-pointer" onMouseEnter={() => setHover(n)} title={`${n} star${n === 1 ? "" : "s"}`}>
          <input type="radio" name={name} value={n} required={required && n === 1} checked={value === n} onChange={() => setValue(n)} className="peer sr-only" />
          <span aria-hidden className={`block rounded transition peer-focus-visible:ring-2 peer-focus-visible:ring-accent ${n <= shown ? "text-[#f5a623]" : "text-black/20"}`} style={{ fontSize: size, lineHeight: 1 }}>★</span>
          <span className="sr-only">{n} star{n === 1 ? "" : "s"}</span>
        </label>
      ))}
      <span className="ml-2 min-w-8 text-sm font-semibold tabular-nums text-muted" aria-hidden>{shown ? `${shown}/5` : ""}</span>
    </fieldset>
  );
}
