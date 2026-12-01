import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/auth";
import { loadMatchData } from "@/lib/matchmaker-data";
import { suggest } from "@/lib/matchmaker";
import { card } from "@/lib/ui";

type Job = { id: string; title: string; location: string | null; status: string; track_id: string | null; skills?: string[] | null; job_applications: { hiring_shortlist?: boolean }[] };

export default async function MatchList() {
  const supabase = await createClient();
  const me = await getProfile();
  const { data } = await supabase
    .from("jobs")
    .select("*, job_applications(*), companies!inner(user_id)")
    .eq("companies.user_id", me?.id ?? "")
    .order("created_at", { ascending: false });
  const jobs = (data ?? []) as unknown as Job[];
  const { candidates, titleOf } = await loadMatchData(null);

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Job Match Maker</h1>
        <p className="mt-1 text-sm text-muted">Pick one of your jobs to see students the platform suggests. A student is suggested when they have 4 or more stars in at least one of the skills the job asks for.</p>
      </div>
      <div className="space-y-3">
        {jobs.map((j) => {
          const skills = j.skills ?? [];
          const matches = suggest(j.track_id, skills, candidates, titleOf).length;
          const shortlisted = j.job_applications.filter((a) => a.hiring_shortlist).length;
          return (
            <Link key={j.id} href={`/company/match/${j.id}`} className={card + " block transition hover:shadow-md " + (j.status === "open" ? "" : "opacity-70")}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold">{j.title}</p>
                  <p className="text-sm text-muted">{j.location ?? "Location not set"} · {j.track_id ? (j.track_id === "it" ? "IT" : "Non-IT") : "Both categories"} · {j.status}</p>
                  {skills.length > 0 ? (
                    <p className="mt-2 flex flex-wrap gap-1.5">{skills.map((k) => <span key={k} className="rounded-full bg-accent/10 px-2.5 py-0.5 text-xs text-accent">{k}</span>)}</p>
                  ) : <p className="mt-2 text-sm text-amber-700">No skills set yet. Open this job to add them and get suggestions.</p>}
                </div>
                <div className="text-right">
                  <p className="text-3xl font-semibold leading-none">{matches}</p>
                  <p className="text-xs text-muted">suggested student{matches === 1 ? "" : "s"}</p>
                  {shortlisted > 0 && <p className="mt-1 text-xs font-medium text-green-700">{shortlisted} shortlisted</p>}
                </div>
              </div>
            </Link>
          );
        })}
        {!jobs.length && <p className="text-muted">You have not posted any jobs yet. Post a job first, with its category and skills.</p>}
      </div>
    </>
  );
}
