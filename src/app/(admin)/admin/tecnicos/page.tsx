import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, HardHat, Power, UserMinus } from "lucide-react";
import { requireAdmin } from "@/core/security/guards";
import { AdminNav } from "@/modules/admin/components/admin-nav";
import { getAdminNavCounts } from "@/modules/admin/service";
import { adminUpdateTechnicianAction } from "@/modules/technicians/actions";
import { PromoteTechnicianForm } from "@/modules/technicians/components/promote-technician-form";
import { listTechniciansForAdmin } from "@/modules/technicians/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Técnicos | Admin",
};

export default async function AdminTecnicosPage() {
  await requireAdmin();
  const [technicians, navCounts] = await Promise.all([
    listTechniciansForAdmin(),
    getAdminNavCounts(),
  ]);

  const activeCount = technicians.filter((t) => t.isActive).length;

  return (
    <div className="min-h-screen bg-[#09090b]">
      <AdminNav active="technicians" {...navCounts} />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-lg font-black uppercase tracking-tight text-white">
              <HardHat className="h-5 w-5 text-[#dc2626]" />
              Técnicos y cuadrillas ({activeCount} activos)
            </h1>
            <p className="text-xs text-zinc-500">
              Cada técnico activo suma 1 lugar por bloque horario en la agenda y
              el cotizador.
            </p>
          </div>
          <Link
            href="/tecnico"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-bold text-zinc-200 hover:border-[#dc2626] hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Abrir portal técnico
          </Link>
        </div>

        <PromoteTechnicianForm />

        {technicians.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#27272a] bg-[#121215] py-12 text-center text-xs text-zinc-500">
            Aún no hay técnicos registrados. Mientras tanto la agenda usa 1
            cuadrilla base y tú puedes operar órdenes desde{" "}
            <Link href="/tecnico" className="text-red-400 hover:underline">
              /tecnico
            </Link>
            .
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {technicians.map((t) => (
              <article
                key={t.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-[#27272a] bg-[#121215] p-5"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-black text-white">{t.name}</h2>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                        t.isActive
                          ? "bg-emerald-950/80 text-emerald-300"
                          : "bg-zinc-800 text-zinc-400"
                      }`}
                    >
                      {t.isActive ? "Disponible" : "Pausado"}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400">{t.email}</p>
                  <p className="font-mono text-[11px] text-zinc-500">
                    {t.phone || "Sin teléfono"}
                  </p>
                  <div className="flex gap-4 pt-2 text-[11px] text-zinc-400">
                    <span>
                      En curso:{" "}
                      <strong className="text-white">{t.activeOrders}</strong>
                    </span>
                    <span>
                      Completadas:{" "}
                      <strong className="text-emerald-400">
                        {t.completedOrders}
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-zinc-800 pt-3">
                  <form action={adminUpdateTechnicianAction}>
                    <input type="hidden" name="userId" value={t.id} />
                    <input type="hidden" name="operation" value="toggle_active" />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-[11px] font-bold text-zinc-200 hover:border-zinc-500 cursor-pointer"
                    >
                      <Power className="h-3 w-3" />
                      {t.isActive ? "Pausar disponibilidad" : "Reactivar"}
                    </button>
                  </form>
                  <form action={adminUpdateTechnicianAction}>
                    <input type="hidden" name="userId" value={t.id} />
                    <input type="hidden" name="operation" value="demote" />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-900 bg-rose-950/40 px-3 py-1.5 text-[11px] font-bold text-rose-300 hover:bg-rose-900/60 cursor-pointer"
                    >
                      <UserMinus className="h-3 w-3" />
                      Quitar rol
                    </button>
                  </form>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
