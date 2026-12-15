import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Calculator, Search, SlidersHorizontal, ThermometerSnowflake } from "lucide-react";
import { formatMxn } from "@/core/utils/format";
import { searchCatalogProducts } from "@/modules/catalog/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Catálogo de Equipos",
  description:
    "Explora nuestros minisplits y aires acondicionados en Santiago, Allende, Montemorelos y el Área Metropolitana de Monterrey, N.L. Filtra por marca, tonelaje, voltaje y tecnología Inverter.",
};

export default async function CatalogoPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    marca?: string;
    tonelaje?: string;
    voltaje?: string;
    inverter?: string;
    modo?: string;
    orden?: string;
  }>;
}) {
  const sp = await searchParams;
  const { items, brands, tonnages } = await searchCatalogProducts({
    q: sp.q,
    brand: sp.marca,
    tonnage: sp.tonelaje,
    voltage: sp.voltaje,
    inverter: sp.inverter === "si" || sp.inverter === "no" ? sp.inverter : "",
    mode:
      sp.modo === "solo_frio" || sp.modo === "frio_calor" ? sp.modo : "",
    sort:
      sp.orden === "precio_asc" || sp.orden === "precio_desc"
        ? sp.orden
        : "destacados",
  });

  const hasFilters = Boolean(
    sp.q || sp.marca || sp.tonelaje || sp.voltaje || sp.inverter || sp.modo
  );

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10">
      <div className="flex flex-col justify-between gap-4 border-b border-[#27272a] pb-6 md:flex-row md:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest text-red-400">
            <ThermometerSnowflake className="h-3.5 w-3.5" />
            Equipos disponibles
          </span>
          <h1 className="mt-1 text-2xl font-black uppercase tracking-tight text-white sm:text-4xl">
            Catálogo de <span className="text-[#dc2626]">minisplits</span>
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Selecciona un equipo para ver su ficha técnica o cotizarlo junto con
            la instalación.
          </p>
        </div>
        <Link
          href="/calculadora-btu"
          className="inline-flex items-center gap-2 rounded-lg border border-red-900/70 bg-red-950/40 px-4 py-2.5 text-xs font-bold text-red-300 transition hover:bg-red-900/60 hover:text-white"
        >
          <Calculator className="h-3.5 w-3.5" />
          <span>¿No sabes qué tonelaje elegir? Calcula BTU</span>
        </Link>
      </div>

      {/* Filters */}
      <form
        action="/catalogo"
        method="GET"
        className="space-y-4 rounded-xl border border-[#27272a] bg-[#16161a] p-5"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input
              type="search"
              name="q"
              defaultValue={sp.q ?? ""}
              placeholder="Buscar modelo o marca..."
              className="input-oscuro w-full pl-9 text-xs"
            />
          </div>

          <select
            name="marca"
            defaultValue={sp.marca ?? ""}
            aria-label="Marca"
            className="input-oscuro text-xs"
          >
            <option value="">Todas las marcas</option>
            {brands.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          <select
            name="tonelaje"
            defaultValue={sp.tonelaje ?? ""}
            aria-label="Tonelaje"
            className="input-oscuro text-xs"
          >
            <option value="">Todos los tonelajes</option>
            {tonnages.map((t) => (
              <option key={t} value={String(t)}>
                {t} Ton ({t * 12000} BTU)
              </option>
            ))}
          </select>

          <select
            name="voltaje"
            defaultValue={sp.voltaje ?? ""}
            aria-label="Voltaje"
            className="input-oscuro text-xs"
          >
            <option value="">Voltaje: todos</option>
            <option value="110V">110V</option>
            <option value="220V">220V</option>
          </select>

          <select
            name="inverter"
            defaultValue={sp.inverter ?? ""}
            aria-label="Tecnología"
            className="input-oscuro text-xs"
          >
            <option value="">Tecnología: todas</option>
            <option value="si">Solo Inverter</option>
            <option value="no">Estándar</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              name="modo"
              defaultValue={sp.modo ?? ""}
              aria-label="Modo"
              className="input-oscuro py-1.5 text-xs"
            >
              <option value="">Modo: todos</option>
              <option value="solo_frio">Solo Frío</option>
              <option value="frio_calor">Frío / Calor</option>
            </select>
            <select
              name="orden"
              defaultValue={sp.orden ?? "destacados"}
              aria-label="Ordenar por"
              className="input-oscuro py-1.5 text-xs"
            >
              <option value="destacados">Ordenar: Destacados</option>
              <option value="precio_asc">Precio: menor a mayor</option>
              <option value="precio_desc">Precio: mayor a menor</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            {hasFilters && (
              <Link
                href="/catalogo"
                className="rounded-lg border border-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-300 hover:text-white"
              >
                Limpiar
              </Link>
            )}
            <button
              type="submit"
              className="btn-rojo-premium rounded-lg px-4 py-2 text-xs font-extrabold uppercase tracking-wider"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Filtrar ({items.length})</span>
            </button>
          </div>
        </div>
      </form>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#27272a] bg-[#16161a]/60 py-16 text-center text-sm text-zinc-400">
          No encontramos equipos con esos filtros.{" "}
          <Link href="/catalogo" className="font-bold text-red-400 hover:underline">
            Ver todos
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((product) => (
            <article
              key={product.id}
              className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[#27272a] bg-[#16161a] shadow-xl transition hover:-translate-y-1 hover:border-zinc-600"
            >
              <Link
                href={`/catalogo/${product.slug}`}
                className="relative block h-48 w-full overflow-hidden border-b border-[#27272a] bg-[#0c0c0e]"
              >
                {product.badge && (
                  <span className="absolute left-3 top-3 z-10 rounded bg-[#dc2626] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                    {product.badge}
                  </span>
                )}
                {product.stock === 0 && (
                  <span className="absolute right-3 top-3 z-10 rounded bg-zinc-900/90 px-2 py-0.5 text-[10px] font-bold uppercase text-zinc-400">
                    Sobre pedido
                  </span>
                )}
                <Image
                  src={product.imageUrl}
                  alt={product.name}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-contain p-4 transition duration-300 group-hover:scale-105"
                />
              </Link>

              <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                        {product.brand}
                      </span>
                      <Link
                        href={`/catalogo/${product.slug}`}
                        className="block text-base font-black uppercase tracking-tight text-white transition group-hover:text-red-400"
                      >
                        {product.name}
                      </Link>
                    </div>
                    <div className="shrink-0 text-right">
                      {product.compareAtPriceMxn && (
                        <span className="block text-[10px] text-zinc-500 line-through">
                          {formatMxn(product.compareAtPriceMxn)}
                        </span>
                      )}
                      <span className="text-base font-black text-white">
                        {formatMxn(product.priceMxn)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[10px] font-bold uppercase">
                    <span className="rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-zinc-300">
                      {product.tonnage} Ton
                    </span>
                    <span className="rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-zinc-300">
                      {product.voltage}
                    </span>
                    <span className="rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-zinc-300">
                      {product.isInverter ? "Inverter" : "Estándar"}
                    </span>
                    <span className="rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-zinc-300">
                      {product.mode === "frio_calor" ? "Frío/Calor" : "Solo Frío"}
                    </span>
                  </div>

                  <p className="line-clamp-2 text-xs leading-relaxed text-zinc-400">
                    {product.description}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Link
                    href={`/catalogo/${product.slug}`}
                    className="inline-flex items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 py-2 text-[11px] font-bold uppercase tracking-wider text-zinc-200 transition hover:text-white"
                  >
                    Ver ficha
                  </Link>
                  <Link
                    href={`/cotizador?equipo=${encodeURIComponent(product.slug)}`}
                    className="inline-flex items-center justify-center rounded-lg bg-[#dc2626] py-2 text-[11px] font-extrabold uppercase tracking-wider text-white transition hover:bg-red-700"
                  >
                    Cotizar
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
