import Link from "next/link";
import Avatar from "@/components/Avatar";
import Stars from "@/components/Stars";
import ConfirmButton from "@/components/ConfirmButton";
import SkillStrength from "@/components/SkillStrength";
import { shortlistCandidate } from "@/app/company/actions";
import { btn, card } from "@/lib/ui";
import type { Suggestion } from "@/lib/matchmaker";

// One suggested student for a job: average stars, each of the job's skills as Strong / Average / Poor, and a Shortlist button.
export default function SuggestionCard({ s, job, best, app }: { s: Suggestion; job: { id: string; title: string }; best: boolean; app?: { stage: string; hiring_shortlist?: boolean } }) {
  return (
    <div className={card}>
      <div className="flex flex-wrap items-start gap-4">
        <Avatar src={s.photo} name={s.name} size={64} />
        <div className="min-w-[11rem] flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">{s.name}</h2>
            {best && <span className="rounded-full bg-[#fff1d6] px-2.5 py-0.5 text-xs font-semibold text-[#9a5b00]">Best match</span>}
            {app?.hiring_shortlist ? <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800">Shortlisted</span>
              : app ? <span className="rounded-full bg-black/5 px-2.5 py-0.5 text-xs font-medium text-muted">Applied · {app.stage}</span> : null}
          </div>
          <p className="text-sm text-muted">{s.college}{s.city ? `, ${s.city}` : ""} · {s.track_id === "it" ? "IT" : "Non-IT"} category</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm">
            <Stars value={s.average ?? 0} size={16} />
            <strong>{s.average?.toFixed(1)}</strong>
            <span className="basis-full text-muted sm:basis-auto">average on these skills · {s.strongCount} strong</span>
          </p>
        </div>
        {app?.hiring_shortlist ? (
          <Link href="/company/applicants" className="w-full rounded-full bg-surface px-4 py-2 text-center text-sm font-medium hover:bg-black/10 sm:w-auto">View in Hiring shortlist</Link>
        ) : (
          <form action={shortlistCandidate} className="w-full sm:w-auto">
            <input type="hidden" name="job_id" value={job.id} /><input type="hidden" name="enrollee_id" value={s.id} />
            <ConfirmButton className={btn + " w-full sm:w-auto"} message={`Shortlist ${s.name} for ${job.title}?\n\nThey will be emailed right away and will appear in your Hiring shortlist.`}>Shortlist</ConfirmButton>
          </form>
        )}
      </div>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2" aria-label={`${s.name}'s skills for this job`}>
        {s.skills.map((k) => <SkillStrength key={k.skill} {...k} />)}
      </ul>
    </div>
  );
}
