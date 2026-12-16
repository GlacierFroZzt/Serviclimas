import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { getDb } from "@/core/db";
import { requireUser } from "@/core/security/guards";
import { listActiveProducts } from "@/modules/catalog/service";
import { customerUnits } from "@/modules/maintenance/schema";
import { getActivePricingCatalog } from "@/modules/pricing/service";
import { QuoteWizard } from "@/modules/quoting/components/quote-wizard";
import { getPublicAvailability } from "@/modules/scheduling/service";
import { getBusinessSettings } from "@/modules/settings/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cotizador en Línea",
};

export default async function CotizadorPage({
  searchParams,
}: {
  searchParams: Promise<{ equipo?: string; servicio?: string; unidad?: string }>;
}) {
  const sp = await searchParams;
  const [user, pricing, products, business, availability] = await Promise.all([
    requireUser("/login?redirect_url=/cotizador"),
    getActivePricingCatalog(),
    listActiveProducts(),
    getBusinessSettings(),
    getPublicAvailability(14),
  ]);

  let linkedUnit: { id: string; label: string } | null = null;
  if (sp.unidad && /^[0-9a-f-]{36}$/i.test(sp.unidad)) {
    const [unit] = await getDb()
      .select({
        id: customerUnits.id,
        customLabel: customerUnits.customLabel,
        locationLabel: customerUnits.locationLabel,
      })
      .from(customerUnits)
      .where(
        and(eq(customerUnits.id, sp.unidad), eq(customerUnits.customerId, user.id))
      )
      .limit(1);
    if (unit) {
      linkedUnit = {
        id: unit.id,
        label: unit.locationLabel
          ? `${unit.customLabel} (${unit.locationLabel})`
          : unit.customLabel,
      };
    }
  }

  const matchedProduct = sp.equipo
    ? products.find((p) => p.slug === sp.equipo)
    : undefined;
  const matchedService = sp.servicio
    ? pricing.services.find((s) => s.slug === sp.servicio)
    : undefined;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/perfil"
            className="mb-2 inline-flex items-center gap-1 text-xs font-bold text-zinc-400 transition hover:text-white"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Volver a mi perfil
          </Link>
          <h1 className="text-xl font-black uppercase tracking-tight text-white sm:text-2xl">
            Cotizador en Línea
          </h1>
          <p className="text-xs text-zinc-400">
            Elige el servicio, cantidad de equipos, extras y ubicación GPS para
            calcular el estimado en vivo.
          </p>
        </div>
        <Link
          href="/calculadora-btu"
          className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-[11px] font-bold text-zinc-300 transition hover:border-[#dc2626] hover:text-white"
        >
          ¿Dudas con el tonelaje? Calculadora BTU →
        </Link>
      </div>

      {pricing.services.length === 0 ? (
        <div className="rounded-xl border border-amber-800 bg-amber-950/40 p-6 text-xs text-amber-200">
          El catálogo de tarifas aún no ha sido inicializado. Ejecuta{" "}
          <code className="rounded bg-black/40 px-1.5 py-0.5">pnpm db:seed</code>.
        </div>
      ) : (
        <QuoteWizard
          pricing={pricing}
          products={products}
          initialServiceId={matchedService?.id ?? ""}
          initialProductId={matchedProduct?.id ?? ""}
          defaultAddress={user.defaultAddress ?? ""}
          coveragePolicy={{
            baseLat: business.baseLat,
            baseLng: business.baseLng,
            freeRadiusKm: business.freeRadiusKm,
            maxCoverageKm: business.maxCoverageKm,
            extraKmRateMxn: business.extraKmRateMxn,
          }}
          isBusinessCustomer={user.role === "empresa"}
          b2bDiscountPercent={business.b2bDiscountPercent}
          volumeDiscountMinQty={business.volumeDiscountMinQty}
          volumeDiscountPercent={business.volumeDiscountPercent}
          availabilityDays={availability.days}
          hasFiscalProfile={Boolean(user.rfc && user.fiscalRegime && user.fiscalZipCode)}
          linkedUnit={linkedUnit}
        />
      )}
    </div>
  );
}
