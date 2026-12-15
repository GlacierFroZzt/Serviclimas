import type { Metadata } from "next";
import { Save } from "lucide-react";
import { requireAdmin } from "@/core/security/guards";
import { AdminNav } from "@/modules/admin/components/admin-nav";
import {
  updatePricingRuleAction,
  updateServiceTypeAction,
} from "@/modules/pricing/actions";
import { ExtraRuleForm } from "@/modules/pricing/components/extra-rule-form";
import { listAllPricingForAdmin } from "@/modules/pricing/service";
import { countPendingReviews } from "@/modules/reviews/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tarifas y Precios | Admin",
};

const CATEGORY_LABELS: Record<string, string> = {
  floor: "Piso / Altura",
  electrical: "Preparación eléctrica",
  mount: "Ubicación del condensador",
  extra: "Materiales y trabajos extras",
};

export default async function AdminPreciosPage() {
  await requireAdmin();
  const [{ services, rules }, pendingReviews] = await Promise.all([
    listAllPricingForAdmin(),
    countPendingReviews(),
  ]);

  const grouped = new Map<string, typeof rules>();
  for (const r of rules) {
    const arr = grouped.get(r.category) ?? [];
    arr.push(r);
    grouped.set(r.category, arr);
  }

  return (
    <div className="min-h-screen bg-[#09090b]">
      <AdminNav active="pricing" pendingReviews={pendingReviews} />

      <main className="mx-auto max-w-5xl space-y-10 px-4 py-8">
        <div>
          <h1 className="text-lg font-black uppercase tracking-tight text-white">
            Tarifas de servicios y reglas de precio
          </h1>
          <p className="text-xs text-zinc-500">
            Los cambios se reflejan de inmediato en /servicios y en el cálculo del
            cotizador.
          </p>
        </div>

        {/* Service types */}
        <section className="space-y-4">
          <h2 className="border-b border-[#27272a] pb-2 text-xs font-extrabold uppercase tracking-widest text-zinc-300">
            Tipos de servicio ({services.length})
          </h2>
          <div className="space-y-3">
            {services.map((s) => (
              <form
                key={s.id}
                action={updateServiceTypeAction}
                className="space-y-3 rounded-xl border border-[#27272a] bg-[#121215] p-4"
              >
                <input type="hidden" name="id" value={s.id} />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    <label className="label-formulario mb-1">Nombre</label>
                    <input
                      name="name"
                      required
                      defaultValue={s.name}
                      className="input-oscuro w-full text-xs"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="label-formulario mb-1">
                      Tarifa base ($ MXN)
                    </label>
                    <input
                      name="basePriceMxn"
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      defaultValue={s.basePriceMxn}
                      className="input-oscuro w-full font-mono text-xs font-bold text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label-formulario mb-1">Minutos</label>
                    <input
                      name="estimatedMinutes"
                      type="number"
                      min="15"
                      required
                      defaultValue={s.estimatedMinutes}
                      className="input-oscuro w-full font-mono text-xs"
                    />
                  </div>
                  <div className="flex items-end justify-between gap-2 sm:col-span-2">
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-300 cursor-pointer">
                      <input
                        type="checkbox"
                        name="isActive"
                        defaultChecked={s.isActive}
                        className="h-4 w-4 accent-[#dc2626]"
                      />
                      Activo
                    </label>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 px-3 py-2 text-[11px] font-bold text-white transition hover:bg-[#dc2626] cursor-pointer"
                    >
                      <Save className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <input
                  name="description"
                  required
                  defaultValue={s.description}
                  className="input-oscuro w-full text-xs text-zinc-300"
                />
              </form>
            ))}
          </div>
        </section>

        {/* Pricing rules by category */}
        <section className="space-y-6">
          <h2 className="border-b border-[#27272a] pb-2 text-xs font-extrabold uppercase tracking-widest text-zinc-300">
            Reglas de entorno y extras
          </h2>
          {Array.from(grouped.entries()).map(([cat, list]) => (
            <div key={cat} className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-red-400">
                {CATEGORY_LABELS[cat] ?? cat}
              </h3>
              {list.map((r) => (
                <form
                  key={r.id}
                  action={updatePricingRuleAction}
                  className="grid grid-cols-1 items-center gap-3 rounded-xl border border-[#27272a] bg-[#121215] p-3.5 sm:grid-cols-12"
                >
                  <input type="hidden" name="id" value={r.id} />
                  <input
                    name="label"
                    required
                    defaultValue={r.label}
                    className="input-oscuro text-xs sm:col-span-7"
                  />
                  <input
                    name="amountMxn"
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    defaultValue={r.amountMxn}
                    className="input-oscuro font-mono text-xs font-bold text-white sm:col-span-2"
                  />
                  <div className="flex items-center justify-between gap-2 sm:col-span-3">
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-300 cursor-pointer">
                      <input
                        type="checkbox"
                        name="isActive"
                        defaultChecked={r.isActive}
                        className="h-4 w-4 accent-[#dc2626]"
                      />
                      Activo
                    </label>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 px-3 py-2 text-[11px] font-bold text-white transition hover:bg-[#dc2626] cursor-pointer"
                    >
                      <Save className="h-3.5 w-3.5" />
                      Guardar
                    </button>
                  </div>
                </form>
              ))}
            </div>
          ))}

          <ExtraRuleForm />
        </section>
      </main>
    </div>
  );
}
