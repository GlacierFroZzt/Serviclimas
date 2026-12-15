import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Calculator,
  MapPin,
  MessageSquareQuote,
  ShieldCheck,
} from "lucide-react";
import { StarRating } from "@/core/ui/stars";
import { formatRelativeDate, getInitials } from "@/core/utils/format";
import { getCurrentAppUser } from "@/modules/auth/service";
import { HeroCarousel } from "@/modules/catalog/components/hero-carousel";
import { listFeaturedProducts } from "@/modules/catalog/service";
import { ReviewModal } from "@/modules/reviews/components/review-modal";
import { listApprovedReviews } from "@/modules/reviews/service";
import { getBusinessSettings } from "@/modules/settings/service";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [products, approvedReviews, business, user] = await Promise.all([
    listFeaturedProducts().catch(() => []),
    listApprovedReviews(6).catch(() => []),
    getBusinessSettings(),
    getCurrentAppUser().catch(() => null),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-20 px-4 py-10">
      <HeroCarousel products={products} city={business.city} />

      {/* Quick navigation pills (great on mobile) */}
      <section className="flex flex-wrap items-center justify-center gap-2.5">
        <Link
          href="/catalogo"
          className="rounded-full border border-zinc-800 bg-[#16161a] px-4 py-2 text-xs font-bold text-zinc-200 transition hover:border-[#dc2626] hover:text-white"
        >
          Ver catálogo completo
        </Link>
        <Link
          href="/servicios"
          className="rounded-full border border-zinc-800 bg-[#16161a] px-4 py-2 text-xs font-bold text-zinc-200 transition hover:border-[#dc2626] hover:text-white"
        >
          Todos los servicios
        </Link>
        <Link
          href="/calculadora-btu"
          className="rounded-full border border-red-900/70 bg-red-950/30 px-4 py-2 text-xs font-bold text-red-300 transition hover:bg-red-900/50 hover:text-white"
        >
          Calculadora de BTU
        </Link>
        <Link
          href="/faq"
          className="rounded-full border border-zinc-800 bg-[#16161a] px-4 py-2 text-xs font-bold text-zinc-200 transition hover:border-zinc-600 hover:text-white"
        >
          Preguntas frecuentes
        </Link>
      </section>

      {/* Highlights strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#27272a] bg-[#16161a]/80 p-5">
          <Calculator className="h-5 w-5 text-[#dc2626]" />
          <h2 className="mt-3 text-xs font-extrabold uppercase tracking-wider text-white">
            Cotización al instante
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
            Calcula tu instalación con o sin equipo, incluyendo piso, preparación
            eléctrica y montaje del condensador.
          </p>
        </div>
        <div className="rounded-xl border border-[#27272a] bg-[#16161a]/80 p-5">
          <MapPin className="h-5 w-5 text-[#dc2626]" />
          <h2 className="mt-3 text-xs font-extrabold uppercase tracking-wider text-white">
            Ubicación GPS exacta
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
            Marca tu domicilio en el mapa para que nuestra cuadrilla llegue sin
            contratiempos a la hora acordada.
          </p>
        </div>
        <div className="rounded-xl border border-[#27272a] bg-[#16161a]/80 p-5">
          <ShieldCheck className="h-5 w-5 text-[#dc2626]" />
          <h2 className="mt-3 text-xs font-extrabold uppercase tracking-wider text-white">
            Seguimiento en tu perfil
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
            Revisa el estatus de tu solicitud, fecha programada y desglose desde
            tu cuenta en cualquier momento.
          </p>
        </div>
      </section>

      {/* Approved reviews */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-black uppercase tracking-tight text-white md:text-2xl">
              Lo que dicen nuestros{" "}
              <span className="text-[#dc2626]">clientes</span>
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              Opiniones reales y aprobadas de quienes ya confían en{" "}
              {business.businessName}.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/resenas"
              className="hidden items-center gap-1 text-xs font-bold uppercase tracking-wider text-zinc-400 transition hover:text-white sm:inline-flex"
            >
              <span>Ver todas</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <ReviewModal defaultName={user?.name ?? ""} />
          </div>
        </div>

        {approvedReviews.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#27272a] bg-[#16161a]/50 px-6 py-12 text-center text-xs text-zinc-400">
            Aún no hay reseñas publicadas. ¡Sé el primero en compartir tu
            experiencia!
          </div>
        ) : (
          <div className="no-scrollbar flex w-full snap-x snap-mandatory gap-4 overflow-x-auto pb-4 pt-1 md:gap-5">
            {approvedReviews.map((review, index) => (
              <article
                key={review.id}
                className="flex w-[82vw] max-w-[360px] shrink-0 snap-start flex-col justify-between gap-4 rounded-xl border border-[#27272a] bg-[#16161a] p-5 shadow-xl transition hover:-translate-y-1 hover:border-zinc-700 sm:w-[340px]"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div
                        className={
                          index % 2 === 0
                            ? "flex h-9 w-9 items-center justify-center rounded-full border border-red-900/50 bg-red-950/70 text-xs font-black text-[#ef4444]"
                            : "flex h-9 w-9 items-center justify-center rounded-full border border-zinc-700 bg-zinc-800 text-xs font-black text-zinc-300"
                        }
                      >
                        {getInitials(review.authorName)}
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-white">
                          {review.authorName}
                        </h3>
                        <span className="text-[10px] text-zinc-500">
                          {formatRelativeDate(review.createdAt)}
                        </span>
                      </div>
                    </div>
                    <StarRating rating={review.rating} size={12} />
                  </div>
                  <p className="text-xs italic leading-relaxed text-zinc-300">
                    &ldquo;{review.comment}&rdquo;
                  </p>
                </div>
                {review.isVerified && (
                  <div className="flex items-center justify-end gap-1 border-t border-zinc-800/70 pt-2 text-[10px] font-bold uppercase tracking-wider text-red-400">
                    <BadgeCheck className="h-3 w-3" />
                    <span>Cliente verificado</span>
                  </div>
                )}
              </article>
            ))}

            <Link
              href="/resenas"
              className="group flex w-[62vw] max-w-[230px] shrink-0 snap-start flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 bg-gradient-to-b from-[#1c1c22] to-[#111115] p-6 text-center transition hover:border-[#dc2626]"
            >
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 text-zinc-400 transition group-hover:border-red-900 group-hover:bg-red-950/40 group-hover:text-[#dc2626]">
                <MessageSquareQuote className="h-5 w-5" />
              </div>
              <span className="text-xs font-black uppercase tracking-wider text-white group-hover:text-red-400">
                Ver más reseñas
              </span>
              <span className="mt-1.5 text-[11px] text-zinc-500">
                Consulta todas las opiniones verificadas
              </span>
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
