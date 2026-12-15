"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Calculator, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { cn } from "@/core/utils/cn";
import { formatMxn } from "@/core/utils/format";
import type { ProductDto } from "@/modules/catalog/service";

const AUTOPLAY_INTERVAL_MS = 10_000;

interface HeroCarouselProps {
  products: ProductDto[];
  city: string;
}

export function HeroCarousel({ products, city }: HeroCarouselProps) {
  const totalSlides = 1 + products.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const prev = useCallback(() => {
    setActiveIndex((i) => (i - 1 + totalSlides) % totalSlides);
  }, [totalSlides]);

  const next = useCallback(() => {
    setActiveIndex((i) => (i + 1) % totalSlides);
  }, [totalSlides]);

  useEffect(() => {
    if (totalSlides <= 1 || isPaused) return;
    const timer = window.setTimeout(next, AUTOPLAY_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [activeIndex, isPaused, totalSlides, next]);

  const getPositionClass = useMemo(() => {
    return (index: number) => {
      if (index === activeIndex) {
        return "z-30 translate-x-0 scale-100 opacity-100 border-[#dc2626] shadow-[0_24px_50px_-12px_rgba(0,0,0,0.85),0_0_28px_rgba(220,38,38,0.22)] pointer-events-auto";
      }
      if (totalSlides > 1 && index === (activeIndex - 1 + totalSlides) % totalSlides) {
        return "z-20 -translate-x-[26%] md:-translate-x-[62%] scale-[0.86] opacity-20 md:opacity-40 border-[#27272a] pointer-events-none md:pointer-events-auto md:hover:opacity-65";
      }
      if (totalSlides > 2 && index === (activeIndex + 1) % totalSlides) {
        return "z-20 translate-x-[26%] md:translate-x-[62%] scale-[0.86] opacity-20 md:opacity-40 border-[#27272a] pointer-events-none md:pointer-events-auto md:hover:opacity-65";
      }
      return "z-10 translate-x-0 scale-75 opacity-0 border-[#27272a] pointer-events-none";
    };
  }, [activeIndex, totalSlides]);

  return (
    <section id="catalogo" className="relative mx-auto max-w-6xl">
      <div className="relative flex h-[470px] w-full items-center justify-center overflow-hidden px-2 md:h-[510px] md:overflow-visible">
        <button
          type="button"
          onClick={prev}
          aria-label="Tarjeta anterior"
          className="absolute left-2 z-40 flex h-10 w-10 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900/90 text-zinc-300 transition hover:border-zinc-600 hover:text-white active:scale-95 md:left-6 cursor-pointer"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div
          className="relative mx-auto h-[410px] w-[88%] max-w-[490px] md:h-[435px] md:w-full"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onFocus={() => setIsPaused(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) {
              setIsPaused(false);
            }
          }}
        >
          {/* Slide 0: Hero CTA */}
          <div
            onClick={() => activeIndex !== 0 && setActiveIndex(0)}
            className={cn(
              "absolute inset-0 flex flex-col items-center justify-between rounded-2xl border bg-[#16161a]/90 p-6 text-center backdrop-blur-md transition-all duration-500 ease-out sm:p-10",
              activeIndex !== 0 && "cursor-pointer",
              getPositionClass(0)
            )}
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border border-red-900/70 bg-red-950/40 px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest text-[#ef4444]">
              <Sparkles className="h-3 w-3" />
              {city}
            </span>

            <div className="space-y-4">
              <h1 className="bg-gradient-to-b from-white to-zinc-300 bg-clip-text text-2xl font-black uppercase leading-none tracking-tight text-transparent sm:text-4xl">
                Evita el calor, cotiza tu instalación hoy
              </h1>
              <p className="mx-auto max-w-md text-xs leading-relaxed text-zinc-300 sm:text-sm">
                Calculamos el costo estimado de tu servicio y materiales extras
                al instante con nuestro cotizador digital y ubicación GPS.
              </p>
            </div>

            <Link
              href="/cotizador"
              className="btn-rojo-premium rounded-full px-7 py-3.5 text-xs font-extrabold uppercase tracking-wider shadow-lg shadow-red-950/50 sm:text-sm"
            >
              <Calculator className="h-4 w-4" />
              <span>Iniciar Cotización Express</span>
            </Link>
          </div>

          {/* Product slides */}
          {products.map((product, idx) => {
            const slideIndex = idx + 1;
            const isActive = activeIndex === slideIndex;
            return (
              <div
                key={product.id}
                onClick={() => !isActive && setActiveIndex(slideIndex)}
                className={cn(
                  "group absolute inset-0 flex flex-col justify-between overflow-hidden rounded-2xl border bg-[#16161a] transition-all duration-500 ease-out",
                  !isActive && "cursor-pointer",
                  getPositionClass(slideIndex)
                )}
              >
                <div className="relative h-40 w-full overflow-hidden border-b border-[#27272a] bg-[#0c0c0e] sm:h-44">
                  {product.badge && (
                    <span className="absolute left-3 top-3 z-10 rounded bg-[#dc2626] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-md">
                      {product.badge}
                    </span>
                  )}
                  <Image
                    src={product.imageUrl}
                    alt={product.name}
                    fill
                    sizes="(max-width: 768px) 88vw, 490px"
                    className="object-contain p-2 opacity-90 transition duration-300 group-hover:scale-105 group-hover:opacity-100 md:object-cover md:p-0"
                    priority={slideIndex <= 2}
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between gap-3 p-5">
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="text-base font-black uppercase tracking-tight text-white transition group-hover:text-red-400 sm:text-lg">
                          {product.name}
                        </h2>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                          {product.brand} · {product.tonnage} Ton ·{" "}
                          {product.voltage}
                          {product.isInverter ? " · Inverter" : ""}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        {product.compareAtPriceMxn && (
                          <span className="block text-[10px] text-zinc-500 line-through">
                            {formatMxn(product.compareAtPriceMxn)}
                          </span>
                        )}
                        <span className="text-sm font-black text-white sm:text-base">
                          {formatMxn(product.priceMxn)}
                        </span>
                      </div>
                    </div>
                    <p className="line-clamp-3 text-xs leading-relaxed text-zinc-400">
                      {product.description}
                    </p>
                  </div>

                  <Link
                    href={`/cotizador?equipo=${encodeURIComponent(product.slug)}`}
                    onClick={(e) => {
                      if (!isActive) {
                        e.preventDefault();
                        setActiveIndex(slideIndex);
                      }
                    }}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-700/60 bg-[#27272a] py-2.5 text-xs font-extrabold uppercase tracking-wider text-white transition hover:border-[#dc2626] hover:bg-[#dc2626]"
                  >
                    <Calculator className="h-3.5 w-3.5" />
                    <span>Cotizar este equipo</span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={next}
          aria-label="Siguiente tarjeta"
          className="absolute right-2 z-40 flex h-10 w-10 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900/90 text-zinc-300 transition hover:border-zinc-600 hover:text-white active:scale-95 md:right-6 cursor-pointer"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Pagination dots */}
      <div className="mt-2 flex items-center justify-center gap-2">
        {Array.from({ length: totalSlides }).map((_, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setActiveIndex(idx)}
            aria-label={`Ir a la tarjeta ${idx + 1}`}
            className={cn(
              "h-2 rounded-full transition-all cursor-pointer",
              idx === activeIndex
                ? "w-7 bg-[#dc2626]"
                : "w-2 bg-zinc-700 hover:bg-zinc-500"
            )}
          />
        ))}
      </div>
    </section>
  );
}
