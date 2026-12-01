// Job Match Maker: suggests students whose stars (1 to 5) are strong for the skills a job asks for.
// A skill is a milestone, and the student's rating for it is the stars given when it was completed.

export type Strength = "strong" | "average" | "poor" | "none";

// 4 and 5 stars are strong, 3 is average, 1 and 2 are poor. No stars yet = not rated.
export const strengthOf = (rating: number | null | undefined): Strength =>
  rating == null ? "none" : rating >= 4 ? "strong" : rating >= 3 ? "average" : "poor";

export const STRENGTH_LABEL: Record<Strength, string> = { strong: "Strong", average: "Average", poor: "Poor", none: "Not rated" };

export type MilestoneRow = { track_id: string; week: number; status: string; rating?: number | null };
export type Candidate = { id: string; track_id: string; name: string; college: string; city: string | null; photo: string | null; milestones: MilestoneRow[] };
export type SkillScore = { skill: string; rating: number | null; strength: Strength };
export type Suggestion = {
  id: string; name: string; college: string; city: string | null; photo: string | null; track_id: string;
  skills: SkillScore[]; strongCount: number; average: number | null;
};

// A student's score for each skill the job asks for
export function scoreSkills(jobSkills: string[], c: Candidate, titleOf: (track: string, week: number) => string): SkillScore[] {
  return jobSkills.map((skill) => {
    const m = c.milestones.find((x) => x.track_id === c.track_id && titleOf(c.track_id, x.week) === skill);
    const rating = m && m.status === "completed" && typeof m.rating === "number" ? m.rating : null;
    return { skill, rating, strength: strengthOf(rating) };
  });
}

// Students with 4 or more stars in at least ONE of the job's skills, best match first.
export function suggest(jobTrack: string | null, jobSkills: string[], candidates: Candidate[], titleOf: (track: string, week: number) => string): Suggestion[] {
  if (!jobSkills.length) return [];
  const out: Suggestion[] = [];
  for (const c of candidates) {
    if (jobTrack && c.track_id !== jobTrack) continue;
    const skills = scoreSkills(jobSkills, c, titleOf);
    const strongCount = skills.filter((s) => s.strength === "strong").length;
    if (strongCount < 1) continue;
    const rated = skills.filter((s) => s.rating != null).map((s) => s.rating as number);
    out.push({
      id: c.id, name: c.name, college: c.college, city: c.city, photo: c.photo, track_id: c.track_id,
      skills, strongCount, average: rated.length ? Math.round((rated.reduce((a, b) => a + b, 0) / rated.length) * 10) / 10 : null,
    });
  }
  return out.sort((a, b) => b.strongCount - a.strongCount || (b.average ?? 0) - (a.average ?? 0) || a.name.localeCompare(b.name));
}
