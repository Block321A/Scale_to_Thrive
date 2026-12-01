import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import Notice from "@/components/Notice";
import Stars from "@/components/Stars";
import StageForm from "@/components/StageForm";
import { averageRating, isRated, ratingWord, type RatedMilestone } from "@/lib/ratings";
import { formatIST, isoToIstInput } from "@/lib/time";
import { btn, btnGhost, card } from "@/lib/ui";

type Row = {
  id: string; stage: string; note: string | null; created_at: string; hiring_shortlist?: boolean; interview_at?: string | null; interview_note?: string | null;
  jobs: { title: string; company_id: string | null };
  enrollees: { id: string; track_id: string; college: string; city_state: string | null; date_of_birth: string | null; gender: string | null; career_goal: string | null; github_url: string | null; resume_path: string | null; details: Record<string, string | null>; enrollee_milestones?: RatedMilestone[];
    profiles: { full_name: string | null; email: string; phone: string | null; photo_url: string | null } };
};

export default async function Applicants({ searchParams }: PageProps<"/company/applicants">) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase
    .from("job_applications")
    .select("*, jobs(title, company_id), enrollees(id, track_id, college, city_state, date_of_birth, gender, career_goal, github_url, resume_path, details, enrollee_milestones(*), profiles(full_name, email, phone, photo_url))")
    .order("created_at", { ascending: false });
  // Row level security already limits this to applicants of this company's own jobs
  const rows = (data ?? []) as unknown as Row[];
  const { data: allTitles } = await supabase.from("track_milestones").select("track_id, week, title");
  const titleOf = (track: string, week: number) => (allTitles ?? []).find((t) => t.track_id === track && t.week === week)?.title ?? `Week ${week}`;
  const shortlist = rows.filter((r) => r.hiring_shortlist);
  const others = rows.filter((r) => !r.hiring_shortlist);

  const renderCard = (r: Row) => {
    const p = r.enrollees.profiles;
    const ms = r.enrollees.enrollee_milestones ?? [];
    const avg = averageRating(ms);
    const rated = ms.filter(isRated).sort((a, b) => a.week - b.week);
    return (
      <div key={r.id} className={card}>
        <div className="flex flex-wrap items-start gap-4">
          <div className="relative size-16 shrink-0 overflow-hidden rounded-full bg-surface ring-2 ring-white shadow">
            {p.photo_url ? <Image src={p.photo_url} alt={p.full_name ?? ""} fill sizes="64px" className="object-cover object-top" unoptimized /> : <span className="grid size-full place-items-center bg-navy text-white">{(p.full_name ?? "?")[0]}</span>}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-lg font-semibold">{p.full_name}</p>
              <span className="rounded-full bg-black/5 px-2.5 py-0.5 text-xs font-medium capitalize">{r.stage}</span>
            </div>
            {r.interview_at && r.stage === "interview" && (
              <p className="mt-1 rounded-xl bg-[#eef5ff] px-3 py-2 text-sm text-navy">
                <strong>Interview:</strong> {formatIST(r.interview_at)}{r.interview_note ? <span className="text-muted"> · {r.interview_note}</span> : null}
              </p>
            )}
            {avg ? (
              <p className="mt-1 flex flex-wrap items-center gap-2" aria-label="Skill rating">
                <Stars value={avg.average} size={20} />
                <strong className="text-base">{avg.average.toFixed(1)}</strong>
                <span className="text-sm text-muted">{ratingWord(avg.average)} · {avg.count} rated skill{avg.count === 1 ? "" : "s"}</span>
              </p>
            ) : <p className="mt-1 text-sm text-muted">No skill ratings yet</p>}
            <p className="text-sm text-muted">For: {r.jobs.title} · {r.enrollees.track_id === "it" ? "IT" : "Non-IT"} track</p>
            <p className="mt-1 text-sm">{p.email} · {p.phone}</p>
            <p className="text-sm text-muted">{r.enrollees.college}{r.enrollees.city_state ? `, ${r.enrollees.city_state}` : ""}</p>
            {r.enrollees.career_goal && <p className="mt-1 text-sm text-muted">Goal: {r.enrollees.career_goal}</p>}
            {r.enrollees.github_url && <p className="text-sm"><a className="text-accent" href={r.enrollees.github_url}>GitHub</a></p>}
            {r.enrollees.resume_path && <p className="text-sm"><a className="text-accent" href={`/company/resume?path=${encodeURIComponent(r.enrollees.resume_path)}`}>Resume</a></p>}
            {rated.length > 0 && (
              <details className="mt-2 text-sm">
                <summary className="cursor-pointer font-medium text-accent">Skill ratings by module</summary>
                <ul className="mt-2 space-y-1.5">
                  {rated.map((m) => (
                    <li key={m.week} className="flex items-center justify-between gap-3 rounded-xl bg-surface px-3 py-2">
                      <span>{titleOf(r.enrollees.track_id, m.week)}</span>
                      <span className="flex shrink-0 items-center gap-1.5"><Stars value={m.rating as number} size={15} /><strong>{m.rating}/5</strong></span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            {r.note && <p className="mt-1 text-sm">Note from applicant: {r.note}</p>}
          </div>
          <div className="flex w-full flex-col items-stretch gap-2 sm:w-auto sm:items-end">
            <StageForm id={r.id} stage={r.stage} interviewAt={isoToIstInput(r.interview_at)} interviewNote={r.interview_note ?? ""} />
            <a href={`/documents/job-application?id=${r.id}`} className={btnGhost}>Download application</a>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Applicants</h1>
        <div className="flex flex-wrap gap-2">
          <a href="/company/export?track=it" className={btn}>Export IT applicants (Excel)</a>
          <a href="/company/export?track=non-it" className={btn}>Export Non-IT applicants (Excel)</a>
          <a href="/company/export" className={btnGhost}>Export all</a>
        </div>
      </div>
      <Notice ok={sp.ok} err={sp.err} />

      {shortlist.length > 0 && (
        <section className="mb-10" aria-labelledby="hs">
          <h2 id="hs" className="text-xl font-semibold tracking-tight">Hiring shortlist <span className="text-muted">({shortlist.length})</span></h2>
          <p className="mb-3 text-sm text-muted">Students you shortlisted from the Job Match Maker. Take them through interview and offer from here.</p>
          <div className="space-y-4 rounded-[28px] bg-[#f0f9f3] p-3 sm:p-4">{shortlist.map(renderCard)}</div>
        </section>
      )}

      <h2 className="mb-3 text-xl font-semibold tracking-tight">{shortlist.length > 0 ? "Applicants" : "All applicants"} <span className="text-muted">({others.length})</span></h2>
      <div className="space-y-4">
        {others.map(renderCard)}
        {!others.length && <p className="text-muted">No applicants yet.</p>}
      </div>
    </>
  );
}
