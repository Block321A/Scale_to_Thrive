import Stars from "@/components/Stars";
import { STRENGTH_LABEL, type Strength } from "@/lib/matchmaker";

const STYLE: Record<Strength, string> = {
  strong: "bg-green-100 text-green-800",
  average: "bg-amber-100 text-amber-800",
  poor: "bg-red-100 text-red-700",
  none: "bg-black/5 text-muted",
};

// One skill with its stars and a Strong / Average / Poor label (4-5 stars strong, 3 average, below 3 poor).
export default function SkillStrength({ skill, rating, strength }: { skill: string; rating: number | null; strength: Strength }) {
  return (
    <li className="flex items-center justify-between gap-3 rounded-xl bg-surface px-3 py-2 text-sm">
      <span className={strength === "none" ? "text-muted" : "font-medium"}>{skill}</span>
      <span className="flex shrink-0 items-center gap-2">
        {rating != null && <Stars value={rating} size={14} />}
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STYLE[strength]}`}>{STRENGTH_LABEL[strength]}{rating != null ? ` · ${rating}/5` : ""}</span>
      </span>
    </li>
  );
}
