// Read-only stars. Accepts decimals (4.3 fills 4 stars and 30% of the fifth).
export default function Stars({ value, size = 18, className = "" }: { value: number; size?: number; className?: string }) {
  const v = Math.max(0, Math.min(5, value));
  const row = "★★★★★";
  return (
    <span
      role="img"
      aria-label={`${v} out of 5 stars`}
      className={`relative inline-block whitespace-nowrap leading-none ${className}`}
      style={{ fontSize: size, letterSpacing: size * 0.06 }}
    >
      <span className="text-black/15" aria-hidden>{row}</span>
      <span className="absolute inset-y-0 left-0 overflow-hidden text-[#f5a623]" style={{ width: `${(v / 5) * 100}%` }} aria-hidden>{row}</span>
    </span>
  );
}
