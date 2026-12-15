import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, ChevronLeft, ChevronRight, Home } from "lucide-react";
import { StarRating } from "@/core/ui/stars";
import { cn } from "@/core/utils/cn";
import { formatRelativeDate, getInitials } from "@/core/utils/format";
import { getCurrentAppUser } from "@/modules/auth/service";
import { ReviewModal } from "@/modules/reviews/components/review-modal";
import { listApprovedReviewsPaginated } from "@/modules/reviews/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reseñas de Clientes",
  description:
    "Consulta opiniones reales de clientes sobre nuestras instalaciones y equipos de aire acondicionado.",
};

export default async function ResenasPage({
  searchParams,
}: {
  searchParams: Promise<{ p?: string; estrellas?: string }>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number.parseInt(sp.p ?? "1", 10) || 1);
  const ratingFilter = sp.estrellas ? Number.parseInt(sp.estrellas, 10) : null;
  const validRating =
    ratingFilter && ratingFilter >= 1 && ratingFilter <= 5 ? ratingFilter : null;

  const [data, user] = await Promise.all([
    listApprovedReviewsPaginated({ page, pageSize: 9, rating: validRating }),
    getCurrentAppUser().catch(() => null),
  ]);

  const buildUrl = (nextPage: number, nextRating: number | null) => {
    const qs = new URLSearchParams();
    if (nextPage > 1) qs.set("p", String(nextPage));
    if (nextRating) qs.set("estrellas", String(nextRating));
    const str = qs.toString();
    return str ? `/resenas?${str}` : "/resenas";
  };

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-12">
      <div className="mx-auto max-w-2xl space-y-4 text-center">
        <span className="inline-block rounded-full border border-zinc-800 bg-zinc-900/70 px-4 py-1 text-[10px] font-black uppercase tracking-widest text-zinc-400">
          Testimonios aprobados
        </span>
        <h1 className="text-3xl font-black uppercase tracking-tight text-white md:text-5xl">
          Opiniones de nuestros{" "}
          <span className="text-[#dc2626]">clientes</span>
        </h1>
        <p className="text-xs leading-relaxed text-zinc-400 sm:text-sm">
          Cada reseña se revisa para garantizar comentarios reales de personas y
          negocios atendidos por nuestro equipo.
        </p>

        {data.overallTotal > 0 && (
          <div className="inline-flex items-center gap-3 rounded-xl border border-[#27272a] bg-[#16161a] px-5 py-3">
            <span className="text-2xl font-black text-white">
              {data.averageRating.toFixed(1)}
            </span>
            <div className="text-left">
              <StarRating rating={data.averageRating} size={14} />
              <span className="block text-[10px] text-zinc-400">
                Basado en {data.overallTotal}{" "}
                {data.overallTotal === 1 ? "reseña" : "reseñas"}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Filters & CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#27272a] pb-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <Link
            href={buildUrl(1, null)}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-xs font-bold transition",
              validRating === null
                ? "border-[#dc2626] bg-[#dc2626] text-white"
                : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white"
            )}
          >
            Todas
          </Link>
          {[5, 4, 3, 2, 1].map((stars) => (
            <Link
              key={stars}
              href={buildUrl(1, stars)}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-xs font-bold transition",
                validRating === stars
                  ? "border-[#dc2626] bg-[#dc2626] text-white"
                  : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white"
              )}
            >
              {stars} ★
            </Link>
          ))}
        </div>
        <ReviewModal defaultName={user?.name ?? ""} />
      </div>

      {data.items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#27272a] bg-[#16161a] py-14 text-center text-sm text-zinc-400">
          No hay reseñas aprobadas con este filtro todavía.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {data.items.map((review) => (
            <article
              key={review.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-[#27272a] bg-[#16161a] p-6 shadow-xl transition hover:border-zinc-700"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border border-red-900/40 bg-red-950/60 text-xs font-black text-[#ef4444]">
                      {getInitials(review.authorName)}
                    </div>
                    <div>
                      <h2 className="text-xs font-bold text-white">
                        {review.authorName}
                      </h2>
                      <span className="text-[10px] text-zinc-500">
                        {formatRelativeDate(review.createdAt)}
                      </span>
                    </div>
                  </div>
                  <div className="rounded border border-zinc-800 bg-zinc-900 px-2 py-1">
                    <StarRating rating={review.rating} size={11} />
                  </div>
                </div>
                <p className="text-xs italic leading-relaxed text-zinc-300">
                  &ldquo;{review.comment}&rdquo;
                </p>
              </div>
              {review.isVerified && (
                <div className="flex items-center justify-end gap-1 border-t border-zinc-800/60 pt-2 text-[10px] font-bold uppercase tracking-wider text-red-400">
                  <BadgeCheck className="h-3 w-3" />
                  <span>Cliente verificado</span>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <Link
            href={buildUrl(Math.max(1, data.page - 1), validRating)}
            aria-disabled={data.page <= 1}
            className={cn(
              "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-300 transition hover:border-zinc-600 hover:text-white",
              data.page <= 1 && "pointer-events-none opacity-40"
            )}
          >
            <ChevronLeft className="h-4 w-4" />
          </Link>

          {Array.from({ length: data.totalPages }).map((_, i) => {
            const p = i + 1;
            return (
              <Link
                key={p}
                href={buildUrl(p, validRating)}
                className={cn(
                  "inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-3 text-xs font-bold transition",
                  p === data.page
                    ? "border-[#dc2626] bg-[#dc2626] text-white"
                    : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-600 hover:text-white"
                )}
              >
                {p}
              </Link>
            );
          })}

          <Link
            href={buildUrl(Math.min(data.totalPages, data.page + 1), validRating)}
            aria-disabled={data.page >= data.totalPages}
            className={cn(
              "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-300 transition hover:border-zinc-600 hover:text-white",
              data.page >= data.totalPages && "pointer-events-none opacity-40"
            )}
          >
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      <div className="pt-4 text-center">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-6 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:border-zinc-700 hover:bg-zinc-800"
        >
          <Home className="h-3.5 w-3.5 text-zinc-400" />
          <span>Volver al inicio</span>
        </Link>
      </div>
    </div>
  );
}
