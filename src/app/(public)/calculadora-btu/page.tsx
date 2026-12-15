import type { Metadata } from "next";
import { BtuCalculator } from "@/modules/btu-calculator/components/btu-calculator";
import { listActiveProducts } from "@/modules/catalog/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Calculadora de BTU",
  description:
    "Calcula cuántos BTU y toneladas necesita tu recámara, sala o negocio calibrado al calor de Nuevo León.",
};

export default async function CalculadoraBtuPage() {
  const products = await listActiveProducts().catch(() => []);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-12">
      <div className="mx-auto max-w-2xl space-y-3 text-center">
        <h1 className="text-3xl font-black uppercase tracking-tight text-white md:text-5xl">
          Calculadora de <span className="text-[#dc2626]">BTU</span>
        </h1>
        <p className="text-xs leading-relaxed text-zinc-400 sm:text-sm">
          Ajustada a las temperaturas reales de Santiago, Monterrey y Nuevo León para evitar
          que tu equipo trabaje forzado o consuma luz de más.
        </p>
      </div>

      <BtuCalculator products={products} />
    </div>
  );
}
