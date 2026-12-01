"use client";

import { useState } from "react";
import { setMilestone } from "@/app/admin/actions";
import StarRating from "@/components/StarRating";
import { field, btn } from "@/lib/ui";

// One student's milestone: pick the status, and when it is Completed the stars (1 to 5) are required.
export default function MilestoneRow({ enrolleeId, week, title, status, rating }: { enrolleeId: string; week: number; title: string; status: string; rating: number | null }) {
  const [s, setS] = useState(status);
  return (
    <form action={setMilestone} className="rounded-2xl bg-surface/70 p-3">
      <input type="hidden" name="enrollee_id" value={enrolleeId} /><input type="hidden" name="week" value={week} />
      <p className="mb-2 text-sm font-medium">Week {week}: {title}</p>
      <div className="flex flex-wrap items-center gap-3">
        <select name="status" value={s} onChange={(e) => setS(e.target.value)} className={field + " sm:w-40"} aria-label={`Week ${week} status`}>
          <option value="not_started">Not started</option><option value="in_progress">In progress</option><option value="completed">Completed</option>
        </select>
        {s === "completed" && (
          <div className="flex items-center gap-2"><span className="text-xs font-semibold uppercase tracking-wide text-brown">Rate *</span><StarRating required defaultValue={rating ?? 0} /></div>
        )}
        <button className={btn + " ml-auto"}>Set</button>
      </div>
    </form>
  );
}
