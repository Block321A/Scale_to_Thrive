// Interview times are entered and shown in Indian Standard Time (the platform's users are in India).
const ZONE = "Asia/Kolkata";

// "Thursday, 4 December 2026 at 10:30 am IST"
export function formatIST(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "full", timeZone: ZONE }).format(d);
  const time = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: ZONE }).format(d);
  return `${date} at ${time.toLowerCase()} IST`;
}

// <input type="datetime-local"> gives "2026-12-04T10:30" (no zone). Read it as IST and return a real timestamp.
export function istInputToIso(local: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return null;
  const d = new Date(`${local}:00+05:30`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

// The reverse, to prefill the input: a stored timestamp -> "2026-12-04T10:30" in IST
export function isoToIstInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour === "24" ? "00" : p.hour}:${p.minute}`;
}
