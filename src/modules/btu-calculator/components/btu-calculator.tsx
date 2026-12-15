"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Calculator, Flame, Info, Sun, ThermometerSnowflake } from "lucide-react";
import { formatMxn } from "@/core/utils/format";
import {
  calculateNuevoLeonBtu,
  type RoofType,
  type SunExposure,
} from "@/modules/btu-calculator/calculator";
import type { ProductDto } from "@/modules/catalog/service";

export function BtuCalculator({ products }: { products: ProductDto[] }) {
  const [lengthM, setLengthM] = useState(4);
  const [widthM, setWidthM] = useState(3.5);
  const [heightM, setHeightM] = useState(2.7);
  const [people, setPeople] = useState(2);
  const [appliances, setAppliances] = useState(1);
  const [sunExposure, setSunExposure] = useState<SunExposure>("media");
  const [roofType, setRoofType] = useState<RoofType>("intermedio");
  const [isKitchen, setIsKitchen] = useState(false);

  const result = useMemo(
    () =>
      calculateNuevoLeonBtu({
        lengthM,
        widthM,
        heightM,
        people,
        appliances,
        sunExposure,
        roofType,
        isKitchen,
      }),
    [lengthM, widthM, heightM, people, appliances, sunExposure, roofType, isKitchen]
  );

  const recommendedProducts = useMemo(() => {
    const exact = products.filter(
      (p) => Math.abs(p.tonnage - result.recommendedTonnage) < 0.05
    );
    if (exact.length > 0) return exact;
    return products.filter((p) => p.tonnage >= result.recommendedTonnage);
  }, [products, result.recommendedTonnage]);

  return (
    <div className="space-y-10">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-5 rounded-xl border border-[#27272a] bg-[#16161a] p-6 lg:col-span-6">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="btu-l" className="label-formulario mb-1.5">
                Largo (m)
              </label>
              <input
                id="btu-l"
                type="number"
                min={1}
                max={30}
                step={0.5}
                value={lengthM}
                onChange={(e) => setLengthM(Number(e.target.value) || 1)}
                className="input-oscuro w-full font-mono text-sm"
              />
            </div>
            <div>
              <label htmlFor="btu-w" className="label-formulario mb-1.5">
                Ancho (m)
              </label>
              <input
                id="btu-w"
                type="number"
                min={1}
                max={30}
                step={0.5}
                value={widthM}
                onChange={(e) => setWidthM(Number(e.target.value) || 1)}
                className="input-oscuro w-full font-mono text-sm"
              />
            </div>
            <div>
              <label htmlFor="btu-h" className="label-formulario mb-1.5">
                Altura (m)
              </label>
              <input
                id="btu-h"
                type="number"
                min={2}
                max={8}
                step={0.1}
                value={heightM}
                onChange={(e) => setHeightM(Number(e.target.value) || 2.7)}
                className="input-oscuro w-full font-mono text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="btu-p" className="label-formulario mb-1.5">
                Personas habituales
              </label>
              <input
                id="btu-p"
                type="number"
                min={1}
                max={40}
                value={people}
                onChange={(e) => setPeople(Number(e.target.value) || 1)}
                className="input-oscuro w-full font-mono text-sm"
              />
            </div>
            <div>
              <label htmlFor="btu-a" className="label-formulario mb-1.5">
                Equipos de calor (TV/PC)
              </label>
              <input
                id="btu-a"
                type="number"
                min={0}
                max={20}
                value={appliances}
                onChange={(e) => setAppliances(Number(e.target.value) || 0)}
                className="input-oscuro w-full font-mono text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="btu-sun" className="label-formulario mb-1.5 flex items-center gap-1">
              <Sun className="h-3 w-3 text-amber-400" />
              Exposición al sol / ventanales
            </label>
            <select
              id="btu-sun"
              value={sunExposure}
              onChange={(e) => setSunExposure(e.target.value as SunExposure)}
              className="input-oscuro w-full text-sm"
            >
              <option value="baja">Baja (espacio sombreado o interior)</option>
              <option value="media">Media (sol moderado parte del día)</option>
              <option value="alta">Alta (sol directo en la tarde / ventanales)</option>
            </select>
          </div>

          <div>
            <label htmlFor="btu-roof" className="label-formulario mb-1.5">
              Tipo de techo / piso
            </label>
            <select
              id="btu-roof"
              value={roofType}
              onChange={(e) => setRoofType(e.target.value as RoofType)}
              className="input-oscuro w-full text-sm"
            >
              <option value="intermedio">Planta intermedia (hay otro piso arriba)</option>
              <option value="techo_aislado">Último piso con techo aislado / impermeabilizado</option>
              <option value="techo_directo">Último piso con losa directa al sol</option>
            </select>
          </div>

          <label className="flex items-center gap-2.5 rounded-lg border border-[#27272a] bg-[#111115] px-4 py-3 text-xs text-zinc-200 cursor-pointer">
            <input
              type="checkbox"
              checked={isKitchen}
              onChange={(e) => setIsKitchen(e.target.checked)}
              className="h-4 w-4 accent-[#dc2626]"
            />
            <Flame className="h-3.5 w-3.5 text-orange-400" />
            <span>Es cocina o espacio abierto con estufa (+4,000 BTU)</span>
          </label>
        </div>

        {/* Result card */}
        <div className="flex flex-col justify-between gap-6 rounded-xl border border-red-900/70 bg-gradient-to-b from-[#1a1416] to-[#16161a] p-6 lg:col-span-6">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-red-900 bg-red-950/60 px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-red-400">
              <ThermometerSnowflake className="h-3.5 w-3.5" />
              Calibrado para clima de Nuevo León
            </span>

            <div>
              <p className="text-xs text-zinc-400">Capacidad recomendada</p>
              <p className="mt-1 text-4xl font-black tracking-tight text-white sm:text-5xl">
                {result.recommendedTonnage.toFixed(1)}{" "}
                <span className="text-[#dc2626]">
                  {result.recommendedTonnage === 1 ? "Tonelada" : "Toneladas"}
                </span>
              </p>
              <p className="mt-1 font-mono text-xs text-zinc-400">
                Equipo sugerido: {result.recommendedBtu.toLocaleString("es-MX")}{" "}
                BTU/h
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="rounded-lg border border-[#27272a] bg-[#0c0c0e]/80 p-3">
                <span className="block text-[10px] font-bold uppercase text-zinc-500">
                  Área calculada
                </span>
                <span className="mt-0.5 block font-mono text-lg font-black text-white">
                  {result.areaM2} m²
                </span>
              </div>
              <div className="rounded-lg border border-[#27272a] bg-[#0c0c0e]/80 p-3">
                <span className="block text-[10px] font-bold uppercase text-zinc-500">
                  Carga térmica estimada
                </span>
                <span className="mt-0.5 block font-mono text-lg font-black text-white">
                  {result.estimatedBtu.toLocaleString("es-MX")} BTU
                </span>
              </div>
            </div>

            {result.notes.length > 0 && (
              <ul className="space-y-1.5 rounded-lg border border-[#27272a] bg-[#0c0c0e]/70 p-4 text-[11px] text-zinc-300">
                {result.notes.map((n, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-400" />
                    <span>{n}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <Link
            href={`/catalogo?tonelaje=${result.recommendedTonnage}`}
            className="btn-rojo-premium w-full rounded-lg py-3.5 text-xs font-extrabold uppercase tracking-wider"
          >
            <Calculator className="h-4 w-4" />
            <span>
              Ver equipos de {result.recommendedTonnage} Ton en el catálogo
            </span>
          </Link>
        </div>
      </div>

      {/* Matching products */}
      <section className="space-y-4">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-white">
          Equipos recomendados para tu espacio
        </h2>
        {recommendedProducts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#27272a] bg-[#16161a]/60 p-6 text-xs text-zinc-400">
            No tenemos equipos en catálogo exactamente de{" "}
            {result.recommendedTonnage} Ton en este momento. Contáctanos o inicia
            una cotización para conseguirlo sobre pedido.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {recommendedProducts.map((p) => (
              <article
                key={p.id}
                className="flex flex-col justify-between overflow-hidden rounded-xl border border-[#27272a] bg-[#16161a] transition hover:border-zinc-600"
              >
                <div className="relative h-40 w-full border-b border-[#27272a] bg-[#0c0c0e]">
                  <Image
                    src={p.imageUrl}
                    alt={p.name}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-contain p-3"
                  />
                </div>
                <div className="space-y-3 p-4">
                  <div>
                    <Link
                      href={`/catalogo/${p.slug}`}
                      className="text-sm font-black uppercase text-white hover:text-red-400"
                    >
                      {p.name}
                    </Link>
                    <p className="text-[11px] text-zinc-500">
                      {p.tonnage} Ton · {p.voltage}
                      {p.isInverter ? " · Inverter" : ""}
                    </p>
                    <p className="mt-1 text-base font-black text-white">
                      {formatMxn(p.priceMxn)}
                    </p>
                  </div>
                  <Link
                    href={`/cotizador?equipo=${encodeURIComponent(p.slug)}`}
                    className="inline-flex w-full items-center justify-center rounded-lg bg-[#dc2626] py-2 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-red-700"
                  >
                    Cotizar con instalación
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
