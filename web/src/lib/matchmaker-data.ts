import { createAdminClient } from "@/lib/supabase/server";
import type { Candidate } from "@/lib/matchmaker";

// Server only. Companies cannot read students who have not applied, so the Match Maker reads them with the
// service key, and ONLY after the page or action has confirmed the job belongs to the signed-in company.
// It returns just what the match screen needs (no email, phone or resume).
export async function loadMatchData(track: string | null, onlyEnrollee?: string) {
  const admin = createAdminClient();
  let q = admin.from("enrollees").select("id, track_id, college, city_state, profiles(full_name, photo_url), enrollee_milestones(*)");
  if (track) q = q.eq("track_id", track);
  if (onlyEnrollee) q = q.eq("id", onlyEnrollee);
  const [{ data: rows }, { data: titles }] = await Promise.all([q, admin.from("track_milestones").select("track_id, week, title")]);

  const titleMap = new Map<string, string>(((titles ?? []) as { track_id: string; week: number; title: string }[]).map((t) => [`${t.track_id}:${t.week}`, t.title]));
  const titleOf = (t: string, w: number) => titleMap.get(`${t}:${w}`) ?? "";

  const candidates: Candidate[] = ((rows ?? []) as unknown as {
    id: string; track_id: string; college: string; city_state: string | null;
    profiles: { full_name: string | null; photo_url: string | null } | null;
    enrollee_milestones: { track_id: string; week: number; status: string; rating?: number | null }[];
  }[]).map((r) => ({
    id: r.id, track_id: r.track_id, name: r.profiles?.full_name ?? "Student", college: r.college, city: r.city_state,
    photo: r.profiles?.photo_url ?? null, milestones: r.enrollee_milestones ?? [],
  }));
  return { candidates, titleOf };
}
