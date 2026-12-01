"use client";

import { useState } from "react";
import { moveStage } from "@/app/company/actions";
import { field, btn } from "@/lib/ui";

const STAGES = ["applied", "shortlisted", "interview", "offered", "selected", "rejected"];

// Moves an applicant to a new stage. Choosing Interview asks for the date and time (and where to join),
// which are put into the email the candidate receives.
export default function StageForm({ id, stage, interviewAt, interviewNote }: { id: string; stage: string; interviewAt: string; interviewNote: string }) {
  const [s, setS] = useState(stage);
  return (
    <form action={moveStage} className="w-full space-y-2 sm:w-72">
      <input type="hidden" name="id" value={id} />
      <div className="flex items-center gap-2">
        <select name="stage" value={s} onChange={(e) => setS(e.target.value)} className={field} aria-label="Stage">
          {STAGES.map((x) => <option key={x}>{x}</option>)}
        </select>
        <button className={btn}>Update</button>
      </div>
      {s === "interview" && (
        <div className="space-y-2 rounded-2xl bg-[#eef5ff] p-3">
          <label className="block text-xs font-semibold text-navy">
            Interview date and time (IST) *
            <input name="interview_at" type="datetime-local" required defaultValue={interviewAt} className={field + " mt-1"} />
          </label>
          <label className="block text-xs font-semibold text-navy">
            Where or how to join (optional)
            <input name="interview_note" maxLength={300} defaultValue={interviewNote} placeholder="Venue, or a meeting link" className={field + " mt-1 font-normal"} />
          </label>
          <p className="text-xs text-muted">The candidate is emailed with this date and time.</p>
        </div>
      )}
    </form>
  );
}
