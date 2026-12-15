import type { Metadata } from "next";
import Link from "next/link";
import { Calculator, Clock, Wrench } from "lucide-react";
import { BRAND_COVERAGE_AREAS } from "@/core/config/constants";
import { formatMxn } from "@/core/utils/format";
import { getActivePricingCatalog } from "@/modules/pricing/service";
import { getBusinessSettings } from "@/modules/settings/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Servicios",
  description:
    "Instalación, mantenimiento preventivo, diagnóstico y reparación, recarga de gas y desinstalación de aires acondicionados.",
};

export default async function ServiciosPage() {
  const [pricing, business] = await Promise.all([
    getActivePricingCatalog(),
    getBusinessSettings(),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-12">
      <div className="mx-auto max-w-2xl space-y-3 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-red-900/70 bg-red-950/40 px-4 py-1 text-[10px] font-extrabold uppercase tracking-widest text-red-400">
          <Wrench className="h-3 w-3" />
          Servicios técnicos en {business.city}
        </span>
        <h1 className="text-3xl font-black uppercase tracking-tight text-white md:text-5xl">
          Nuestros <span className="text-[#dc2626]">servicios</span>
        </h1>
        <p className="text-xs leading-relaxed text-zinc-400 sm:text-sm">
          Tarifas base transparentes. Puedes cotizar 1 o varios equipos en la
          misma orden y obtener {business.volumeDiscountPercent}% de descuento en
          servicio a partir de {business.volumeDiscountMinQty} unidades.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {pricing.services.map((service) => (
          <article
            key={service.id}
            className="flex flex-col justify-between gap-6 rounded-2xl border border-[#27272a] bg-[#16161a] p-6 shadow-xl transition hover:border-zinc-600"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-base font-black uppercase tracking-tight text-white">
                  {service.name}
                </h2>
                <span className="shrink-0 rounded-lg border border-red-900/60 bg-red-950/40 px-2.5 py-1 font-mono text-xs font-black text-red-300">
                  {formatMxn(service.basePriceMxn)}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-zinc-400">
                {service.description}
              </p>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-zinc-500">
                <Clock className="h-3.5 w-3.5 text-[#dc2626]" />
                Duración aproximada: {service.estimatedMinutes} min
              </p>
            </div>

            <Link
              href={`/cotizador?servicio=${encodeURIComponent(service.slug)}`}
              className="btn-rojo-premium w-full rounded-lg py-3 text-xs font-extrabold uppercase tracking-wider"
            >
              <Calculator className="h-3.5 w-3.5" />
              <span>Cotizar este servicio</span>
            </Link>
          </article>
        ))}
      </div>

      <div className="space-y-1.5 rounded-xl border border-[#27272a] bg-[#16161a]/70 p-6 text-center text-xs text-zinc-400">
        <p className="font-semibold text-zinc-200">
          Cobertura en {BRAND_COVERAGE_AREAS}.
        </p>
        <p>
          Radio de traslado sin recargo:{" "}
          <strong className="text-white">{business.freeRadiusKm} km</strong> desde
          nuestra base en {business.city}. Cobertura estándar hasta{" "}
          <strong className="text-white">{business.maxCoverageKm} km</strong> (
          {formatMxn(business.extraKmRateMxn)} por km adicional).
        </p>
      </div>
    </div>
  );
}
