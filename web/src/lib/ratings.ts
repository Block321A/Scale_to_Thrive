// Star ratings (1 to 5) given for each completed skill / milestone.
export type RatedMilestone = { week: number; status: string; rating?: number | null };

export const isRated = (m: RatedMilestone) => m.status === "completed" && typeof m.rating === "number" && m.rating >= 1 && m.rating <= 5;

// Average of the stars, one decimal (for example 4.3). null when nothing is rated yet.
export function averageRating(ms: RatedMilestone[]): { average: number; count: number } | null {
  const rated = ms.filter(isRated).map((m) => m.rating as number);
  if (!rated.length) return null;
  const avg = rated.reduce((a, b) => a + b, 0) / rated.length;
  return { average: Math.round(avg * 10) / 10, count: rated.length };
}

// Completed milestones still waiting for a rating
export const unratedCompleted = (ms: RatedMilestone[]) => ms.filter((m) => m.status === "completed" && !isRated(m)).length;

export const ratingWord = (avg: number) => (avg >= 4.5 ? "Outstanding" : avg >= 3.5 ? "Strong" : avg >= 2.5 ? "Good" : avg >= 1.5 ? "Developing" : "Beginner");
