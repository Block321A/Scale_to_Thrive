"use client";

import { useEffect, useRef, useState } from "react";
import { field } from "@/lib/ui";
import type { SkillOptions } from "@/lib/job-skills";

type Cat = "" | "it" | "non-it" | "both";

// Step 1: who the job is for (IT, Non-IT or both). Step 2: skills to pick, taken from that category's milestones.
export default function JobTargeting({ options, initialCategory = "", initialSkills = [] }: { options: SkillOptions; initialCategory?: Cat; initialSkills?: string[] }) {
  const [cat, setCat] = useState<Cat>(initialCategory);
  const [picked, setPicked] = useState<string[]>(initialSkills);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const groups: { label: string; items: string[] }[] =
    cat === "it" ? [{ label: "", items: options.it }]
    : cat === "non-it" ? [{ label: "", items: options["non-it"] }]
    : cat === "both" ? [{ label: "IT skills", items: options.it }, { label: "Non-IT skills", items: options["non-it"] }]
    : [];
  const all = groups.flatMap((g) => g.items);

  // Changing the category drops chosen skills that no longer belong to it
  const changeCat = (c: Cat) => {
    setCat(c);
    const ok = new Set(c === "it" ? options.it : c === "non-it" ? options["non-it"] : c === "both" ? [...options.it, ...options["non-it"]] : []);
    setPicked((p) => p.filter((s) => ok.has(s)));
    setOpen(false);
  };
  const toggle = (s: string) => setPicked((p) => (p.includes(s) ? p.filter((x) => x !== s) : [...p, s]));

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  return (
    <>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted" htmlFor="category">1. Category *</label>
        <select id="category" name="category" required value={cat} onChange={(e) => changeCat(e.target.value as Cat)} className={field}>
          <option value="" disabled>Select IT, Non-IT or both</option>
          <option value="it">IT</option>
          <option value="non-it">Non-IT</option>
          <option value="both">Both (IT and Non-IT)</option>
        </select>
      </div>

      <div ref={box} className="relative sm:col-span-2">
        <label className="mb-1 block text-xs font-medium text-muted">2. Skills needed (from the {cat === "both" ? "IT and Non-IT" : cat === "it" ? "IT" : cat === "non-it" ? "Non-IT" : "chosen"} milestones)</label>
        <button
          type="button"
          disabled={!cat}
          aria-expanded={open}
          aria-haspopup="listbox"
          onClick={() => setOpen((v) => !v)}
          className={field + " flex items-center justify-between text-left disabled:cursor-not-allowed disabled:bg-black/[0.03] disabled:text-muted"}
        >
          <span className={picked.length ? "" : "text-muted"}>
            {!cat ? "Choose a category first" : picked.length ? `${picked.length} skill${picked.length === 1 ? "" : "s"} selected` : "Select skills"}
          </span>
          <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden className={`transition ${open ? "rotate-180" : ""}`}><path d="M5 7l5 6 5-6z" /></svg>
        </button>

        {open && (
          <div role="listbox" aria-multiselectable className="absolute z-30 mt-1 max-h-72 w-full overflow-auto rounded-2xl border border-black/10 bg-white p-2 shadow-xl">
            <div className="flex justify-between px-2 pb-1 text-xs">
              <button type="button" className="font-medium text-accent" onClick={() => setPicked(all)}>Select all</button>
              <button type="button" className="font-medium text-muted" onClick={() => setPicked([])}>Clear</button>
            </div>
            {groups.map((g) => (
              <div key={g.label || "list"}>
                {g.label && <p className="px-2 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-brown">{g.label}</p>}
                {g.items.map((s) => (
                  <label key={g.label + s} className="flex cursor-pointer items-center gap-3 rounded-xl px-2 py-2 text-sm hover:bg-surface">
                    <input type="checkbox" checked={picked.includes(s)} onChange={() => toggle(s)} className="size-4 accent-[#0071e3]" />
                    {s}
                  </label>
                ))}
                {!g.items.length && <p className="px-2 py-2 text-sm text-muted">No milestones yet.</p>}
              </div>
            ))}
            <button type="button" onClick={() => setOpen(false)} className="mt-2 w-full rounded-full bg-accent py-2 text-sm font-medium text-white">Done</button>
          </div>
        )}

        {picked.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-2">
            {picked.map((s) => (
              <li key={s} className="flex items-center gap-1 rounded-full bg-accent/10 py-1 pl-3 pr-1 text-sm text-accent">
                {s}
                <button type="button" onClick={() => toggle(s)} aria-label={`Remove ${s}`} className="grid size-6 place-items-center rounded-full hover:bg-accent/20">×</button>
                <input type="hidden" name="skills" value={s} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
