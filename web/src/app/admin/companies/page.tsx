import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import Notice from "@/components/Notice";
import { createCompany, deleteCompany, resendLink } from "../actions";
import ConfirmButton from "@/components/ConfirmButton";
import { field, btn, btnGhost, btnDanger, card } from "@/lib/ui";

export default async function Companies({ searchParams }: PageProps<"/admin/companies">) {
  const sp = await searchParams;
  const supabase = await createClient();
  const [{ data }, { data: jobRows }] = await Promise.all([
    supabase.from("companies").select("id, name, email, description, logo_path").order("created_at", { ascending: false }),
    supabase.from("jobs").select("company_id, job_applications(id)").not("company_id", "is", null),
  ]);
  // What deleting a company would also remove (shown in the confirmation)
  const usage = new Map<string, { jobs: number; apps: number }>();
  for (const j of (jobRows ?? []) as unknown as { company_id: string; job_applications: unknown[] }[]) {
    const u = usage.get(j.company_id) ?? { jobs: 0, apps: 0 };
    u.jobs++; u.apps += j.job_applications?.length ?? 0;
    usage.set(j.company_id, u);
  }
  const logo = (p: string) => supabase.storage.from("logos").getPublicUrl(p).data.publicUrl;
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Companies</h1>
        <a href="/admin/export?type=companies" className={btnGhost}>Export Excel</a>
      </div>
      <Notice ok={sp.ok} err={sp.err} />
      <form action={createCompany} className={card + " mb-8 grid gap-3 sm:grid-cols-2"}>
        <h2 className="font-semibold sm:col-span-2">Add a company</h2>
        <input name="name" required placeholder="Company name" className={field} />
        <input name="email" type="email" required placeholder="Company login email" className={field} />
        <textarea name="description" rows={2} placeholder="Short description" className={field + " sm:col-span-2"} />
        <label className="text-sm sm:col-span-2">Logo (PNG, JPG, WebP or SVG, up to 2 MB)<input name="logo" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className={field} /></label>
        <div className="sm:col-span-2"><button className={btn}>Create and email set-password link</button></div>
      </form>
      <div className="grid gap-4 md:grid-cols-2">
        {(data ?? []).map((c) => (
          <div key={c.id} className={card + " flex gap-4"}>
            <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-surface">
              {c.logo_path && <Image src={logo(c.logo_path)} alt={c.name} fill sizes="64px" className="object-contain p-1" unoptimized />}
            </div>
            <div className="min-w-0">
              <p className="font-semibold">{c.name}</p><p className="text-sm text-muted">{c.email}</p>
              <p className="mt-1 text-sm text-muted">{c.description}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <form action={resendLink}><input type="hidden" name="email" value={c.email} /><input type="hidden" name="from" value="/admin/companies" /><button className={btnGhost}>Resend set-password email</button></form>
                <form action={deleteCompany}>
                  <input type="hidden" name="id" value={c.id} />
                  <ConfirmButton
                    className={btnDanger}
                    message={`Delete ${c.name}?\n\nThis permanently removes its login, ${usage.get(c.id)?.jobs ?? 0} job${(usage.get(c.id)?.jobs ?? 0) === 1 ? "" : "s"} and ${usage.get(c.id)?.apps ?? 0} student application${(usage.get(c.id)?.apps ?? 0) === 1 ? "" : "s"} to those jobs. It cannot be undone.`}
                  >Delete company</ConfirmButton>
                </form>
              </div>
            </div>
          </div>
        ))}
        {!data?.length && <p className="text-muted">No companies yet.</p>}
      </div>
    </>
  );
}
