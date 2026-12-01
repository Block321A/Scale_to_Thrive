import { createClient } from "@/lib/supabase/server";
import Notice from "@/components/Notice";
import { setTrackMilestone, resendLink } from "../actions";
import MilestoneRow from "@/components/MilestoneRow";
import Stars from "@/components/Stars";
import { averageRating, unratedCompleted } from "@/lib/ratings";
import ConfirmButton from "@/components/ConfirmButton";
import { btn, btnGhost, field, card, th, td, table, thead, tbody, tr } from "@/lib/ui";

export default async function Enrollees({ searchParams }: PageProps<"/admin/enrollees">) {
  const sp = await searchParams;
  const open = typeof sp.open === "string" ? sp.open : "";
  const supabase = await createClient();
  const { data: enrollees } = await supabase
    .from("enrollees")
    .select("id, track_id, college, profiles(full_name, email), enrollee_milestones(*)")
    .order("created_at", { ascending: false });
  const { data: titles } = await supabase.from("track_milestones").select("track_id, week, title").order("week");

  const maxWeeks = Math.max(1, ...["it", "non-it"].map((t) => (titles ?? []).filter((x) => x.track_id === t).length));

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Enrollees</h1>
        <div className="flex flex-wrap gap-2">
          <a href="/admin/export?type=enrollees&track=it" className={btn}>Export IT enrollees (Excel)</a>
          <a href="/admin/export?type=enrollees&track=non-it" className={btn}>Export Non-IT enrollees (Excel)</a>
          <a href="/admin/export?type=members" className={btnGhost}>Export all members (Excel)</a>
        </div>
      </div>
      <Notice ok={sp.ok} err={sp.err} />

      {/* One change for a whole category */}
      <form action={setTrackMilestone} className={card + " mb-6 space-y-3"}>
        <div>
          <h2 className="font-semibold">Set a milestone for a whole category</h2>
          <p className="text-sm text-muted">Update every student in IT, Non-IT or both at once. You can still change one student below.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-4">
          <select name="scope" required defaultValue="" className={field} aria-label="Category">
            <option value="" disabled>Category</option>
            <option value="it">All IT students</option>
            <option value="non-it">All Non-IT students</option>
            <option value="all">Both categories</option>
          </select>
          <select name="week" required defaultValue="" className={field} aria-label="Week">
            <option value="" disabled>Week</option>
            {Array.from({ length: maxWeeks }, (_, i) => <option key={i + 1} value={i + 1}>Week {i + 1}</option>)}
          </select>
          <select name="status" required defaultValue="" className={field} aria-label="Status">
            <option value="" disabled>Status</option>
            <option value="not_started">Not started</option>
            <option value="in_progress">In progress</option>
            <option value="completed">Completed</option>
          </select>
          <ConfirmButton message="This changes the milestone for every student in the chosen category and replaces what is set now. Continue?" className={btn}>Apply to all</ConfirmButton>
        </div>
        <label className="flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" name="earlier" className="size-4" /> Also set all earlier weeks (1 up to the chosen week) to this status
        </label>
      </form>

      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
        <table className={table}>
          <thead className={thead}><tr className="border-b border-black/5"><th className={th}>Enrollee</th><th className={th}>Track</th><th className={th}>Progress</th><th className={th}></th></tr></thead>
          <tbody className={tbody}>
            {(enrollees ?? []).map((e) => {
              const p = e.profiles as unknown as { full_name: string | null; email: string } | null;
              const ms = (e.enrollee_milestones ?? []) as { week: number; status: string; rating?: number | null }[];
              const avg = averageRating(ms);
              const needRating = unratedCompleted(ms);
              const done = ms.filter((m) => m.status === "completed").length;
              return (
                <tr key={e.id} className={tr}>
                  <td className={td}><p className="font-medium">{p?.full_name}</p><p className="text-muted">{p?.email}</p><p className="text-muted">{e.college}</p></td>
                  <td className={td} data-label="Track">{e.track_id === "it" ? "IT" : "Non-IT"}</td>
                  <td className={td} data-label="Progress">
                    {done} of {ms.length || 12} completed
                    {avg && <span className="mt-1 flex items-center gap-1.5"><Stars value={avg.average} size={15} /><strong className="text-sm">{avg.average.toFixed(1)}</strong><span className="text-xs text-muted">({avg.count} rated)</span></span>}
                    {needRating > 0 && <span className="mt-1 inline-block rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">{needRating} completed need{needRating === 1 ? "s" : ""} a rating</span>}
                  </td>
                  <td className={td}>
                    <div className="flex flex-wrap gap-2">
                      <a href={`?open=${e.id}`} className={btnGhost}>Milestones</a>
                      <form action={resendLink}><input type="hidden" name="email" value={p?.email ?? ""} /><input type="hidden" name="from" value="/admin/enrollees" /><button className={btnGhost}>Resend set-password email</button></form>
                    </div>
                    {open === e.id && (
                      <div className="mt-3 space-y-2">
                        {(titles ?? []).filter((t) => t.track_id === e.track_id).map((t) => {
                          const cur = ms.find((m) => m.week === t.week);
                          return <MilestoneRow key={t.week} enrolleeId={e.id} week={t.week} title={t.title} status={cur?.status ?? "not_started"} rating={cur?.rating ?? null} />;
                        })}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
            {!enrollees?.length && <tr><td className={td} colSpan={4}>No enrollees yet. Finalize an application to create one.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
