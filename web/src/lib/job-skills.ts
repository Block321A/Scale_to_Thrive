import type { SupabaseClient } from "@supabase/supabase-js";

export type Category = "it" | "non-it" | "both";
export type SkillOptions = { it: string[]; "non-it": string[] };

// The skills a job can ask for are the milestone topics of each category, so they follow whatever the admin edits there.
export async function loadSkillOptions(supabase: SupabaseClient): Promise<SkillOptions> {
  const { data } = await supabase.from("track_milestones").select("track_id, week, title").order("week");
  const out: SkillOptions = { it: [], "non-it": [] };
  for (const m of (data ?? []) as { track_id: string; title: string }[]) {
    if (m.track_id === "it" || m.track_id === "non-it") if (!out[m.track_id].includes(m.title)) out[m.track_id].push(m.title);
  }
  return out;
}

export const asCategory = (v: string): Category | null => (v === "it" || v === "non-it" || v === "both" ? v : null);

// Category "both" means the job is relevant to every student (stored as no track).
export const trackFor = (c: Category): string | null => (c === "both" ? null : c);

export function skillsFor(o: SkillOptions, c: Category): string[] {
  return c === "both" ? [...new Set([...o.it, ...o["non-it"]])] : o[c];
}

// Keeps only skills that really belong to the chosen category (the browser is never trusted).
export function allowedSkills(o: SkillOptions, c: Category, chosen: string[]): string[] {
  const ok = new Set(skillsFor(o, c));
  return [...new Set(chosen.map((s) => s.trim()).filter((s) => ok.has(s)))];
}
