import type { Metadata } from "next";
import Link from "next/link";
import {
  AirVent,
  Calendar,
  ChevronLeft,
  Save,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { requireUser } from "@/core/security/guards";
import { formatDateOnly } from "@/core/utils/format";
import { updateCustomerUnitAction } from "@/modules/maintenance/actions";
import { listCustomerUnits } from "@/modules/maintenance/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mis Equipos",
};

const HEALTH_BADGE = {
  al_dia: {
    label: "Mantenimiento al día",
    cls: "border-emerald-800 bg-emerald-950/60 text-emerald-300",
  },
  proximo: {
    label: "Mantenimiento próximo",
    cls: "border-amber-800 bg-amber-950/60 text-amber-300",
  },
  vencido: {
    label: "Mantenimiento vencido",
    cls: "border-rose-800 bg-rose-950/60 text-rose-300",
  },
} as const;

export default async function MisEquiposPage() {
  const user = await requireUser("/login?redirect_url=/mis-equipos");
  const units = await listCustomerUnits(user.id);

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            href="/perfil"
            className="mb-2 inline-flex items-center gap-1 text-xs font-bold text-zinc-400 hover:text-white"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Volver a mi perfil
          </Link>
          <h1 className="flex items-center gap-2 text-xl font-black uppercase tracking-tight text-white sm:text-2xl">
            <AirVent className="h-6 w-6 text-[#dc2626]" />
            Mis equipos ({units.length})
          </h1>
          <p className="mt-0.5 text-xs text-zinc-400">
            Tus aires acondicionados instalados se registran automáticamente al
            completar el servicio para controlar garantías y mantenimientos cada
            6 meses.
          </p>
        </div>
        <Link
          href="/cotizador"
          className="btn-rojo-premium rounded-lg px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider"
        >
          Cotizar servicio
        </Link>
      </div>

      {units.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#27272a] bg-[#16161a]/50 py-16 text-center text-xs text-zinc-400">
          <AirVent className="mx-auto mb-3 h-8 w-8 text-zinc-600" />
          <p className="font-semibold text-zinc-200">
            Aún no tienes equipos registrados.
          </p>
          <p className="mx-auto mt-1 max-w-md text-zinc-500">
            Cuando marquemos tu próxima instalación como completada, aparecerá
            aquí con su fecha de garantía y próximo mantenimiento.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {units.map((unit) => {
            const badge = HEALTH_BADGE[unit.health];
            return (
              <article
                key={unit.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[#27272a] bg-[#16161a] p-5"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${badge.cls}`}
                    >
                      {badge.label}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-bold ${
                        unit.warrantyActive ? "text-emerald-400" : "text-zinc-500"
                      }`}
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {unit.warrantyActive
                        ? `Garantía hasta ${formatDateOnly(unit.warrantyUntil)}`
                        : "Garantía vencida"}
                    </span>
                  </div>

                  <div>
                    <h2 className="text-base font-black text-white">
                      {unit.customLabel}
                    </h2>
                    {unit.locationLabel && (
                      <p className="text-xs text-zinc-400">{unit.locationLabel}</p>
                    )}
                    {unit.productBrand && unit.productTonnage && (
                      <p className="text-[11px] text-zinc-500">
                        {unit.productBrand} · {unit.productTonnage} Ton
                      </p>
                    )}
                  </div>

                  <dl className="grid grid-cols-2 gap-2 rounded-xl border border-zinc-800 bg-[#0c0c0e] p-3 text-[11px]">
                    <div>
                      <dt className="text-zinc-500">Instalado</dt>
                      <dd className="font-semibold text-white">
                        {formatDateOnly(unit.installedAt)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-zinc-500">Próximo mantto.</dt>
                      <dd className="font-semibold text-white">
                        {formatDateOnly(unit.nextMaintenanceAt)}
                      </dd>
                    </div>
                    {unit.lastMaintenanceAt && (
                      <div>
                        <dt className="text-zinc-500">Último mantto.</dt>
                        <dd className="font-semibold text-zinc-300">
                          {formatDateOnly(unit.lastMaintenanceAt)}
                        </dd>
                      </div>
                    )}
                    {unit.originOrderId && (
                      <div>
                        <dt className="text-zinc-500">Orden origen</dt>
                        <dd>
                          <Link
                            href={`/ordenes/${unit.originOrderId}`}
                            className="font-bold text-red-400 hover:underline"
                          >
                            Ver orden #{unit.originOrderId}
                          </Link>
                        </dd>
                      </div>
                    )}
                  </dl>

                  <details className="rounded-lg border border-zinc-800/80 bg-[#0c0c0e] p-3">
                    <summary className="cursor-pointer text-[11px] font-bold text-zinc-400 hover:text-white">
                      Editar etiqueta / número de serie
                    </summary>
                    <form
                      action={updateCustomerUnitAction}
                      className="mt-3 space-y-2"
                    >
                      <input type="hidden" name="unitId" value={unit.id} />
                      <input
                        type="text"
                        name="customLabel"
                        required
                        defaultValue={unit.customLabel}
                        placeholder="Nombre del equipo"
                        className="input-oscuro w-full text-xs"
                      />
                      <input
                        type="text"
                        name="locationLabel"
                        defaultValue={unit.locationLabel ?? ""}
                        placeholder="Ubicación (ej. Recámara principal)"
                        className="input-oscuro w-full text-xs"
                      />
                      <input
                        type="text"
                        name="serialNumber"
                        defaultValue={unit.serialNumber ?? ""}
                        placeholder="Número de serie (opcional)"
                        className="input-oscuro w-full font-mono text-xs"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 rounded bg-zinc-800 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-zinc-700 cursor-pointer"
                      >
                        <Save className="h-3 w-3" />
                        Guardar
                      </button>
                    </form>
                  </details>
                </div>

                <Link
                  href={`/cotizador?servicio=mantenimiento-preventivo&unidad=${unit.id}`}
                  className="btn-rojo-premium w-full rounded-xl py-3 text-xs font-extrabold uppercase tracking-wider"
                >
                  <Wrench className="h-3.5 w-3.5" />
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Agendar mantenimiento</span>
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
