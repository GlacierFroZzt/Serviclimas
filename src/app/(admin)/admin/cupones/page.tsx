import type { Metadata } from "next";
import { Pause, Play, Trash2 } from "lucide-react";
import { requireAdmin } from "@/core/security/guards";
import { formatDateOnly, formatMxn, toMoneyNumber } from "@/core/utils/format";
import { AdminNav } from "@/modules/admin/components/admin-nav";
import {
  deleteCouponAction,
  toggleCouponAction,
} from "@/modules/pricing/actions";
import { CouponForm } from "@/modules/pricing/components/coupon-form";
import { listCouponsForAdmin } from "@/modules/pricing/service";
import { countPendingReviews } from "@/modules/reviews/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cupones | Admin",
};

export default async function AdminCuponesPage() {
  await requireAdmin();
  const [couponList, pendingReviews] = await Promise.all([
    listCouponsForAdmin(),
    countPendingReviews(),
  ]);

  return (
    <div className="min-h-screen bg-[#09090b]">
      <AdminNav active="coupons" pendingReviews={pendingReviews} />

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8">
        <div>
          <h1 className="text-lg font-black uppercase tracking-tight text-white">
            Cupones promocionales ({couponList.length})
          </h1>
          <p className="text-xs text-zinc-500">
            Crea códigos de descuento porcentuales o fijos aplicables desde el
            cotizador.
          </p>
        </div>

        <CouponForm />

        {couponList.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#27272a] bg-[#121215] py-12 text-center text-xs text-zinc-500">
            Aún no has creado ningún cupón promocional.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {couponList.map((c) => {
              const expired = c.isExpired;
              return (
                <div
                  key={c.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-[#27272a] bg-[#121215] p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded border border-red-900/60 bg-red-950/40 px-2.5 py-0.5 font-mono text-xs font-black text-red-300">
                        {c.code}
                      </span>
                      <span className="text-xs font-bold text-white">
                        {c.discountType === "percent"
                          ? `${toMoneyNumber(c.value)}% de descuento`
                          : `${formatMxn(c.value)} de descuento`}
                      </span>
                      {!c.isActive && (
                        <span className="rounded bg-zinc-800 px-2 py-0.5 text-[10px] font-bold uppercase text-zinc-400">
                          Pausado
                        </span>
                      )}
                      {expired && (
                        <span className="rounded bg-rose-950 px-2 py-0.5 text-[10px] font-bold uppercase text-rose-300">
                          Vencido
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-400">
                      Mínimo: {formatMxn(c.minOrderMxn)} · Usos: {c.usedCount}
                      {c.maxUses !== null ? ` / ${c.maxUses}` : " (ilimitado)"}
                      {c.expiresAt
                        ? ` · Vence: ${formatDateOnly(c.expiresAt.toISOString().slice(0, 10))}`
                        : ""}
                    </p>
                    {c.description && (
                      <p className="text-[11px] text-zinc-500">{c.description}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <form action={toggleCouponAction}>
                      <input type="hidden" name="id" value={c.id} />
                      <input
                        type="hidden"
                        name="nextActive"
                        value={String(!c.isActive)}
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-bold text-zinc-300 hover:text-white cursor-pointer"
                      >
                        {c.isActive ? (
                          <>
                            <Pause className="h-3.5 w-3.5" />
                            Pausar
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5" />
                            Activar
                          </>
                        )}
                      </button>
                    </form>
                    <form action={deleteCouponAction}>
                      <input type="hidden" name="id" value={c.id} />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-900 bg-rose-950/40 px-3 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-900 hover:text-white cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
