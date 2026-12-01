"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { sendEmail, mails } from "@/lib/email";
import { asCategory, trackFor, allowedSkills, loadSkillOptions } from "@/lib/job-skills";
import { loadMatchData } from "@/lib/matchmaker-data";
import { scoreSkills } from "@/lib/matchmaker";
import { formatIST, istInputToIso } from "@/lib/time";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function postJob(f: FormData) {
  const me = await requireRole("company");
  const supabase = await createClient();
  const { data: company } = await supabase.from("companies").select("id").eq("user_id", me.id).single();
  if (!company) redirect("/company?err=" + encodeURIComponent("Company profile not found"));
  const category = asCategory(str(f, "category"));
  if (!category) redirect("/company?err=" + encodeURIComponent("Choose a category: IT, Non-IT or both"));
  const skills = allowedSkills(await loadSkillOptions(supabase), category, f.getAll("skills").map(String));
  const { error } = await supabase.from("jobs").insert({
    company_id: company.id, is_special: false, posted_by: me.id,
    title: str(f, "title"), description: str(f, "description"), location: str(f, "location") || null,
    track_id: trackFor(category), apply_by: str(f, "apply_by") || null, external_url: str(f, "external_url") || null,
    ...(skills.length ? { skills } : {}),
  });
  const msg = error ? (error.message.includes("skills") ? "Skills could not be saved yet: run the database update (add-job-skills.sql) first" : error.message) : "";
  redirect(error ? `/company?err=${encodeURIComponent(msg)}` : "/company?ok=" + encodeURIComponent("Job posted"));
}

export async function toggleJob(f: FormData) {
  await requireRole("company");
  const supabase = await createClient();
  await supabase.from("jobs").update({ status: str(f, "status") }).eq("id", str(f, "id"));
  revalidatePath("/company");
}

const NEEDS_UPDATE = "Run the database update (add-job-matchmaker.sql) in Supabase first";

// Moves an applicant to a new stage and emails them. The Interview stage needs a date and time, which go into the email.
export async function moveStage(f: FormData) {
  await requireRole("company");
  const supabase = await createClient();
  const id = str(f, "id");
  const stage = str(f, "stage");
  const to = (msg: string, ok = true) => redirect(`/company/applicants?${ok ? "ok" : "err"}=${encodeURIComponent(msg)}`);

  const update: Record<string, unknown> = { stage };
  let when = "";
  let where = "";
  if (stage === "interview") {
    const iso = istInputToIso(str(f, "interview_at"));
    if (!iso) return to("Choose the interview date and time before moving the candidate to Interview", false);
    if (new Date(iso).getTime() < Date.now() - 5 * 60 * 1000) return to("That interview time is in the past. Choose a future date and time", false);
    where = str(f, "interview_note").slice(0, 300);
    update.interview_at = iso;
    update.interview_note = where || null;
    when = formatIST(iso);
  }
  const { error } = await supabase.from("job_applications").update(update).eq("id", id);
  if (error) return to(/interview_|hiring_shortlist/.test(error.message) ? NEEDS_UPDATE : error.message, false);

  const { data: ja } = await supabase
    .from("job_applications")
    .select("jobs(title, companies(name)), enrollees(profiles(full_name, email))")
    .eq("id", id).single();
  const row = ja as unknown as { jobs: { title: string; companies: { name: string } | null }; enrollees: { profiles: { full_name: string | null; email: string } } } | null;
  if (row) {
    const who = row.enrollees.profiles.full_name ?? "there";
    const comp = row.jobs.companies?.name ?? "the company";
    const m = stage === "shortlisted" ? mails.jobShortlisted(who, row.jobs.title, comp) : mails.stage(who, row.jobs.title, comp, stage, { when, note: where });
    await sendEmail(row.enrollees.profiles.email, m);
  }
  revalidatePath("/company/applicants");
  revalidatePath("/profile");
  to(stage === "interview" ? `Interview set for ${when} and the candidate was emailed` : "Stage updated and applicant emailed");
}

// ---- Job Match Maker -----------------------------------------------------------------

// Lets the company fix the category and skills of a job it already posted (these drive the suggestions).
export async function updateJobSkills(f: FormData) {
  await requireRole("company");
  const supabase = await createClient();
  const jobId = str(f, "job_id");
  const dest = `/company/match/${jobId}`;
  const category = asCategory(str(f, "category"));
  if (!category) redirect(`${dest}?err=${encodeURIComponent("Choose a category: IT, Non-IT or both")}`);
  const skills = allowedSkills(await loadSkillOptions(supabase), category, f.getAll("skills").map(String));
  const { error } = await supabase.from("jobs").update({ track_id: trackFor(category), skills }).eq("id", jobId);
  revalidatePath("/company/match");
  revalidatePath(dest);
  redirect(`${dest}?${error ? "err" : "ok"}=${encodeURIComponent(error ? (error.message.includes("skills") ? "Skills could not be saved yet: run the database update (add-job-skills.sql) first" : error.message) : "Category and skills saved")}`);
}

// Shortlists a suggested student: creates their application for this job (stage Shortlisted), puts it in the
// company's Hiring shortlist, and emails the student.
export async function shortlistCandidate(f: FormData) {
  const me = await requireRole("company");
  const supabase = await createClient();
  const jobId = str(f, "job_id");
  const enrolleeId = str(f, "enrollee_id");
  const to = (msg: string, ok = true) => redirect(`/company/match/${jobId}?${ok ? "ok" : "err"}=${encodeURIComponent(msg)}`);

  // 1. The job must be this company's own (checked through the company's login, not the form)
  const { data: jobRow } = await supabase.from("jobs").select("id, title, status, track_id, skills, companies!inner(name, user_id)").eq("id", jobId).eq("companies.user_id", me.id).maybeSingle();
  const job = jobRow as unknown as { id: string; title: string; status: string; track_id: string | null; skills: string[] | null; companies: { name: string } } | null;
  if (!job) return to("That job was not found", false);
  if (job.status !== "open") return to("This job is closed. Reopen it to shortlist candidates", false);

  // 2. The student must exist and belong to the job's category
  const admin = createAdminClient();
  const { data: enr } = await admin.from("enrollees").select("id, track_id, profiles(full_name, email)").eq("id", enrolleeId).maybeSingle();
  const student = enr as unknown as { id: string; track_id: string; profiles: { full_name: string | null; email: string } } | null;
  if (!student) return to("That student was not found", false);
  if (job.track_id && student.track_id !== job.track_id) return to("This student is in the other category", false);

  // 3. Their strong skills for this job, recomputed here so the email never trusts the browser
  const { candidates, titleOf } = await loadMatchData(null, enrolleeId);
  const strong = candidates[0] ? scoreSkills(job.skills ?? [], candidates[0], titleOf).filter((s) => s.strength === "strong").map((s) => s.skill) : [];
  if (!strong.length) return to("This student no longer has 4 or more stars in any of the job's skills", false);

  // 4. Create (or upgrade) the application
  const { data: existing } = await admin.from("job_applications").select("id, stage, hiring_shortlist").eq("job_id", jobId).eq("enrollee_id", enrolleeId).maybeSingle();
  if (existing?.hiring_shortlist) return to(`${student.profiles.full_name ?? "This student"} is already in your hiring shortlist`, false);
  if (existing?.stage === "rejected") return to("You rejected this student for this job earlier", false);

  const write = existing
    ? await admin.from("job_applications").update({ hiring_shortlist: true, ...(existing.stage === "applied" ? { stage: "shortlisted" } : {}) }).eq("id", existing.id)
    : await admin.from("job_applications").insert({ job_id: jobId, enrollee_id: enrolleeId, stage: "shortlisted", hiring_shortlist: true });
  if (write.error) return to(/hiring_shortlist/.test(write.error.message) ? NEEDS_UPDATE : write.error.message, false);

  // 5. Email the student (not when they were already further along, for example at interview)
  const name = student.profiles.full_name ?? "there";
  if (!existing || existing.stage === "applied") await sendEmail(student.profiles.email, mails.jobShortlisted(name, job.title, job.companies.name, strong));

  revalidatePath("/company/match");
  revalidatePath(`/company/match/${jobId}`);
  revalidatePath("/company/applicants");
  revalidatePath("/profile");
  to(`${name} was shortlisted and emailed. Find them in Applicants under "Hiring shortlist".`);
}
