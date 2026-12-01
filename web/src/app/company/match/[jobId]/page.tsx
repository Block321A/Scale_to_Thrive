import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/auth";
import { loadMatchData } from "@/lib/matchmaker-data";
import { suggest } from "@/lib/matchmaker";
import { loadSkillOptions } from "@/lib/job-skills";
import { updateJobSkills } from "../../actions";
import SuggestionCard from "@/components/SuggestionCard";
import Notice from "@/components/Notice";
import JobTargeting from "@/components/JobTargeting";
import { btn, card } from "@/lib/ui";

export default async function MatchJob({ params, searchParams }: PageProps<"/company/match/[jobId]">) {
  const { jobId } = await params;
  const sp = await searchParams;
  const supabase = await createClient();
  const me = await getProfile();

  // Only this company's own job
  const { data } = await supabase
    .from("jobs")
    .select("*, companies!inner(user_id)")
    .eq("id", jobId)
    .eq("companies.user_id", me?.id ?? "")
    .maybeSingle();
  const job = data as unknown as { id: string; title: string; status: string; location: string | null; track_id: string | null; skills?: string[] | null } | null;
  if (!job) notFound();

  const skills = job.skills ?? [];
  const [options, match, { data: apps }] = await Promise.all([
    loadSkillOptions(supabase),
    loadMatchData(job.track_id),
    createAdminClient().from("job_applications").select("*").eq("job_id", job.id),
  ]);
  const suggestions = suggest(job.track_id, skills, match.candidates, match.titleOf);
  const appOf = new Map(((apps ?? []) as { enrollee_id: string; stage: string; hiring_shortlist?: boolean }[]).map((a) => [a.enrollee_id, a]));
  const shown = suggestions.filter((s) => appOf.get(s.id)?.stage !== "rejected");
  const category = job.track_id === "it" ? "it" : job.track_id === "non-it" ? "non-it" : "both";

  return (
    <>
      <Link href="/company/match" className="text-sm text-accent">← All jobs</Link>
      <div className="mb-4 mt-2">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{job.title}</h1>
        <p className="mt-1 text-sm text-muted">{job.location ?? "Location not set"} · {category === "both" ? "Both categories" : category === "it" ? "IT" : "Non-IT"} · {job.status}</p>
        {skills.length > 0 && <p className="mt-2 flex flex-wrap gap-1.5">{skills.map((k) => <span key={k} className="rounded-full bg-accent/10 px-2.5 py-0.5 text-xs text-accent">{k}</span>)}</p>}
      </div>
      <Notice ok={sp.ok} err={sp.err} />

      <details className={card + " mb-4"} open={!skills.length}>
        <summary className="cursor-pointer font-semibold">{skills.length ? "Edit category and skills" : "Set the category and skills to get suggestions"}</summary>
        <form action={updateJobSkills} className="mt-3 grid gap-3 sm:grid-cols-2">
          <input type="hidden" name="job_id" value={job.id} />
          <JobTargeting options={options} initialCategory={category} initialSkills={skills} />
          <div className="sm:col-span-2"><button className={btn}>Save and refresh suggestions</button></div>
        </form>
      </details>

      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl bg-white px-4 py-3 text-xs shadow-sm">
        <span className="font-semibold">How stars are read:</span>
        <span className="rounded-full bg-green-100 px-2.5 py-0.5 font-semibold text-green-800">Strong · 4 to 5 stars</span>
        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-amber-800">Average · 3 stars</span>
        <span className="rounded-full bg-red-100 px-2.5 py-0.5 font-semibold text-red-700">Poor · below 3</span>
      </div>

      {!skills.length ? (
        <p className="text-muted">This job has no skills yet, so there is nothing to match. Add them above.</p>
      ) : (
        <>
          <p className="mb-3 text-sm text-muted">{shown.length} student{shown.length === 1 ? "" : "s"} with 4 or more stars in at least one of the skills above, best match first.</p>
          <div className="space-y-4">
            {shown.map((s, i) => <SuggestionCard key={s.id} s={s} job={job} best={i === 0} app={appOf.get(s.id)} />)}
            {!shown.length && <p className="text-muted">No student has 4 or more stars in these skills yet. Students earn stars as they complete skills, so check back later or add more skills.</p>}
          </div>
          <p className="mt-6 text-xs text-muted">Contact details and resumes stay hidden until you shortlist a student. Shortlisting emails them and adds the job to their profile.</p>
        </>
      )}
    </>
  );
}
