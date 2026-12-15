import type { Metadata } from "next";
import Link from "next/link";
import { Check, Trash2, X } from "lucide-react";
import type { ReviewStatus } from "@/core/config/constants";
import { requireAdmin } from "@/core/security/guards";
import { StarRating } from "@/core/ui/stars";
import { cn } from "@/core/utils/cn";
import { formatDateTime } from "@/core/utils/format";
import { AdminNav } from "@/modules/admin/components/admin-nav";
import { moderateReviewAction } from "@/modules/reviews/actions";
import { listReviewsForAdmin } from "@/modules/reviews/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Moderación de Reseñas | Admin",
};

const TABS: { key: ReviewStatus | "all"; label: string }[] = [
  { key: "pending", label: "Pendientes" },
  { key: "approved", label: "Aprobadas" },
  { key: "rejected", label: "Rechazadas" },
  { key: "all", label: "Todas" },
];

export default async function AdminResenasPage({
  searchParams,
}: {
  searchParams: Promise<{ estatus?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const raw = sp.estatus ?? "pending";
  const status: ReviewStatus | "all" = TABS.some((t) => t.key === raw)
    ? (raw as ReviewStatus | "all")
    : "pending";

  const { items, summary } = await listReviewsForAdmin(status);

  return (
    <div className="min-h-screen bg-[#09090b]">
      <AdminNav active="reviews" pendingReviews={summary.pending} />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
        <div>
          <h1 className="text-lg font-black uppercase tracking-tight text-white">
            Moderación de reseñas
          </h1>
          <p className="text-xs text-zinc-500">
            Aprueba las opiniones legítimas para mostrarlas en la página de inicio
            y en /resenas.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-[#27272a] pb-3">
          {TABS.map((tab) => {
            const countLabel =
              tab.key === "all"
                ? summary.pending + summary.approved + summary.rejected
                : summary[tab.key];
            return (
              <Link
                key={tab.key}
                href={`/admin/resenas?estatus=${tab.key}`}
                className={cn(
                  "rounded-lg border px-3 py-1.5 text-xs font-bold transition",
                  status === tab.key
                    ? "border-[#dc2626] bg-[#dc2626] text-white"
                    : "border-zinc-800 bg-[#121215] text-zinc-400 hover:text-white"
                )}
              >
                {tab.label} ({countLabel})
              </Link>
            );
          })}
        </div>

        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#27272a] bg-[#121215] py-12 text-center text-xs text-zinc-500">
            No hay reseñas en esta categoría.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {items.map((review) => (
              <article
                key={review.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-[#27272a] bg-[#121215] p-5 md:flex-row md:items-start"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-sm font-bold text-white">
                      {review.authorName}
                    </span>
                    <StarRating rating={review.rating} size={13} />
                    <span className="rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[10px] font-bold uppercase text-zinc-400">
                      {review.status}
                    </span>
                    {review.isVerified && (
                      <span className="text-[10px] font-bold uppercase text-emerald-400">
                        Cuenta verificada
                      </span>
                    )}
                  </div>
                  <p className="text-xs italic leading-relaxed text-zinc-300">
                    &ldquo;{review.comment}&rdquo;
                  </p>
                  <span className="block text-[10px] text-zinc-500">
                    Enviada: {formatDateTime(review.createdAt)}
                  </span>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {review.status !== "approved" && (
                    <form action={moderateReviewAction}>
                      <input type="hidden" name="reviewId" value={review.id} />
                      <input type="hidden" name="decision" value="approved" />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-600 cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Aprobar
                      </button>
                    </form>
                  )}
                  {review.status !== "rejected" && (
                    <form action={moderateReviewAction}>
                      <input type="hidden" name="reviewId" value={review.id} />
                      <input type="hidden" name="decision" value="rejected" />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-800 bg-amber-950/50 px-3 py-1.5 text-xs font-bold text-amber-300 transition hover:bg-amber-900/60 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                        Rechazar
                      </button>
                    </form>
                  )}
                  <form action={moderateReviewAction}>
                    <input type="hidden" name="reviewId" value={review.id} />
                    <input type="hidden" name="decision" value="delete" />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-900 bg-rose-950/50 px-3 py-1.5 text-xs font-bold text-rose-300 transition hover:bg-rose-900 hover:text-white cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Eliminar
                    </button>
                  </form>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
