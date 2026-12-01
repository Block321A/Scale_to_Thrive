import Link from "next/link";
import Notice from "@/components/Notice";
import ConfirmButton from "@/components/ConfirmButton";
import { saveMilestone, addMilestone, moveMilestone, deleteMilestone } from "../actions";
import { field, btn, btnDanger, card } from "@/lib/ui";

export type M = { track_id: string; week: number; title: string; details: string | null };

export default function MilestonesView({ track, milestones, counts, started, ok, err }: {
  track: "it" | "non-it"; milestones: M[]; counts: Record<string, number>;
  started: Map<number, { done: number; going: number }>; ok?: string | string[]; err?: string | string[];
}) {
  const name = track === "it" ? "IT" : "Non-IT";
  const count = (t: string) => counts[t] ?? 0;
  return (
    <>
      <div className="mb-2">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Milestones</h1>
        <p className="mt-1 text-sm text-muted">The weekly plan of each category. Changes show right away on the home page curriculum, student profiles, resumes and the skills offered when posting jobs.</p>
      </div>
      <Notice ok={ok} err={err} />

      <div role="tablist" className="mb-6 mt-4 inline-flex rounded-full bg-black/[0.06] p-1">
        {(["it", "non-it"] as const).map((t) => (
          <Link key={t} href={`/admin/milestones?track=${t}`} role="tab" aria-selected={t === track}
            className={`rounded-full px-5 py-2 text-sm font-semibold transition ${t === track ? "bg-white shadow" : "text-muted"}`}>
            {t === "it" ? "IT" : "Non-IT"} <span className="text-muted">({count(t)})</span>
          </Link>
        ))}
      </div>

      <div className="space-y-4">
        {milestones.map((m, i) => {
          const st = started.get(m.week);
          const students = (st?.done ?? 0) + (st?.going ?? 0);
          return (
            <div key={m.week} id={`w${m.week}`} className={card + " scroll-mt-40"}>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-navy px-3 py-1 text-xs font-semibold text-white">Week {m.week}</span>
                {st && <span className="text-xs text-muted">{st.done} completed · {st.going} in progress</span>}
                <div className="ml-auto flex gap-1.5">
                  <form action={moveMilestone}>
                    <input type="hidden" name="track" value={track} /><input type="hidden" name="week" value={m.week} /><input type="hidden" name="dir" value="up" />
                    <button disabled={i === 0} aria-label={`Move week ${m.week} up`} className="grid size-9 place-items-center rounded-full bg-black/[0.06] hover:bg-black/10 disabled:opacity-30">↑</button>
                  </form>
                  <form action={moveMilestone}>
                    <input type="hidden" name="track" value={track} /><input type="hidden" name="week" value={m.week} /><input type="hidden" name="dir" value="down" />
                    <button disabled={i === milestones.length - 1} aria-label={`Move week ${m.week} down`} className="grid size-9 place-items-center rounded-full bg-black/[0.06] hover:bg-black/10 disabled:opacity-30">↓</button>
                  </form>
                </div>
              </div>

              <form action={saveMilestone} className="space-y-2">
                <input type="hidden" name="track" value={track} /><input type="hidden" name="week" value={m.week} />
                <input name="title" required maxLength={120} defaultValue={m.title} className={field + " font-medium"} aria-label={`Week ${m.week} title`} />
                <textarea name="details" rows={2} maxLength={600} defaultValue={m.details ?? ""} placeholder="What is covered this week (shown on the home page)" className={field} aria-label={`Week ${m.week} details`} />
                <div className="flex justify-end"><button className={btn}>Save changes</button></div>
              </form>

              <form action={deleteMilestone} className="mt-2 text-right">
                <input type="hidden" name="track" value={track} /><input type="hidden" name="week" value={m.week} />
                <ConfirmButton
                  className={btnDanger}
                  message={`Remove Week ${m.week} (${m.title}) from the ${name} category?${students ? ` ${students} student${students === 1 ? " has" : "s have"} progress on it, and that progress will be deleted.` : ""} Later weeks move up by one.`}
                >Remove this week</ConfirmButton>
              </form>
            </div>
          );
        })}
        {!milestones.length && <p className="text-muted">No milestones yet. Add the first one below.</p>}

        <form action={addMilestone} className={card + " space-y-2 border border-dashed border-black/15 bg-white/60"}>
          <input type="hidden" name="track" value={track} />
          <h2 className="font-semibold">Add Week {milestones.length + 1} to {name}</h2>
          <input name="title" required maxLength={120} placeholder="Milestone title, for example Docker Basics" className={field} />
          <textarea name="details" rows={2} maxLength={600} placeholder="What is covered (optional)" className={field} />
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-muted">Students already in {name} get this week as &quot;Not started&quot;.</p>
            <button className={btn}>Add milestone</button>
          </div>
        </form>
      </div>

      <p className="mt-6 text-xs text-muted">Hint: the home page headline, emails and the website description still say &quot;12-week&quot; in a few fixed sentences. The curriculum list, week counts, progress and resumes follow the milestones above.</p>
    </>
  );
}
