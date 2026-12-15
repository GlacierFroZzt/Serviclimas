import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { requireUser } from "@/core/security/guards";
import { listActiveProducts } from "@/modules/catalog/service";
import { getActivePricingCatalog } from "@/modules/pricing/service";
import { QuoteWizard } from "@/modules/quoting/components/quote-wizard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cotizador en Línea",
};

export default async function CotizadorPage({
  searchParams,
}: {
  searchParams: Promise<{ equipo?: string }>;
}) {
  const sp = await searchParams;
  const [user, pricing, products] = await Promise.all([
    requireUser("/login?redirect_url=/cotizador"),
    getActivePricingCatalog(),
    listActiveProducts(),
  ]);

  const matchedProduct = sp.equipo
    ? products.find((p) => p.slug === sp.equipo)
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
            Cotizador de Instalación
          </h1>
          <p className="text-xs text-zinc-400">
            Configura las condiciones técnicas de tu domicilio y calcula el total
            estimado al instante.
          </p>
        </div>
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
          initialProductId={matchedProduct?.id ?? ""}
          defaultAddress={user.defaultAddress ?? ""}
        />
      )}
    </div>
  );
}
