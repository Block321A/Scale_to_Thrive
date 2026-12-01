import { createClient } from "@/lib/supabase/server";
import MilestonesView, { type M } from "./MilestonesView";

export default async function Milestones({ searchParams }: PageProps<"/admin/milestones">) {
  const sp = await searchParams;
  const track = sp.track === "non-it" ? "non-it" : "it";
  const supabase = await createClient();
  const [{ data: all }, { data: progress }] = await Promise.all([
    supabase.from("track_milestones").select("track_id, week, title, details").order("week"),
    supabase.from("enrollee_milestones").select("track_id, week, status").neq("status", "not_started"),
  ]);
  const rows = (all ?? []) as M[];
  const counts: Record<string, number> = {};
  for (const m of rows) counts[m.track_id] = (counts[m.track_id] ?? 0) + 1;
  const started = new Map<number, { done: number; going: number }>();
  for (const p of (progress ?? []) as { track_id: string; week: number; status: string }[]) {
    if (p.track_id !== track) continue;
    const c = started.get(p.week) ?? { done: 0, going: 0 };
    if (p.status === "completed") c.done++; else c.going++;
    started.set(p.week, c);
  }
  return <MilestonesView track={track} milestones={rows.filter((m) => m.track_id === track)} counts={counts} started={started} ok={sp.ok} err={sp.err} />;
}
