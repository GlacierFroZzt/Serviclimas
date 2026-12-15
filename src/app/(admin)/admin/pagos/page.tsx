import type { Metadata } from "next";
import Link from "next/link";
import { Check, FileText, X } from "lucide-react";
import { requireAdmin } from "@/core/security/guards";
import { cn } from "@/core/utils/cn";
import { formatDateTime, formatMxn } from "@/core/utils/format";
import { AdminNav } from "@/modules/admin/components/admin-nav";
import { reviewPaymentAction } from "@/modules/payments/actions";
import type { PaymentRecordStatus } from "@/modules/payments/schema";
import { listPaymentsForAdmin } from "@/modules/payments/service";
import { countPendingReviews } from "@/modules/reviews/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pagos y Comprobantes | Admin",
};

const TABS: { key: PaymentRecordStatus | "all"; label: string }[] = [
  { key: "pending", label: "Por validar" },
  { key: "succeeded", label: "Confirmados" },
  { key: "failed", label: "Rechazados" },
  { key: "refunded", label: "Reembolsados" },
  { key: "all", label: "Todos" },
];

export default async function AdminPagosPage({
  searchParams,
}: {
  searchParams: Promise<{ estatus?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const raw = sp.estatus ?? "pending";
  const status: PaymentRecordStatus | "all" = TABS.some((t) => t.key === raw)
    ? (raw as PaymentRecordStatus | "all")
    : "pending";

  const [{ items, summary }, pendingReviews] = await Promise.all([
    listPaymentsForAdmin(status),
    countPendingReviews(),
  ]);

  return (
    <div className="min-h-screen bg-[#09090b]">
      <AdminNav
        active="payments"
        pendingReviews={pendingReviews}
        pendingPayments={summary.pending}
      />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
        <div>
          <h1 className="text-lg font-black uppercase tracking-tight text-white">
            Validación de pagos y comprobantes
          </h1>
          <p className="text-xs text-zinc-500">
            Revisa los comprobantes SPEI guardados en almacenamiento privado y
            actualiza el saldo de cada orden.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-[#27272a] pb-3">
          {TABS.map((tab) => {
            const countVal =
              tab.key === "all"
                ? summary.pending +
                  summary.succeeded +
                  summary.failed +
                  summary.refunded
                : summary[tab.key];
            return (
              <Link
                key={tab.key}
                href={`/admin/pagos?estatus=${tab.key}`}
                className={cn(
                  "rounded-lg border px-3 py-1.5 text-xs font-bold transition",
                  status === tab.key
                    ? "border-[#dc2626] bg-[#dc2626] text-white"
                    : "border-zinc-800 bg-[#121215] text-zinc-400 hover:text-white"
                )}
              >
                {tab.label} ({countVal})
              </Link>
            );
          })}
        </div>

        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#27272a] bg-[#121215] py-12 text-center text-xs text-zinc-500">
            No hay comprobantes en esta categoría.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {items.map(({ payment, folio, orderTotalMxn, customerName }) => (
              <article
                key={payment.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-[#27272a] bg-[#121215] p-5 md:flex-row md:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/ordenes/${payment.orderId}`}
                      className="rounded bg-zinc-800 px-2 py-0.5 font-mono text-xs font-bold text-white hover:bg-[#dc2626]"
                    >
                      {folio}
                    </Link>
                    <span className="text-sm font-black text-white">
                      {formatMxn(payment.amountMxn)}
                    </span>
                    <span className="text-xs text-zinc-400">
                      de {formatMxn(orderTotalMxn)} ·{" "}
                      {payment.provider === "transfer" ? "SPEI" : "Efectivo"}
                    </span>
                    <span className="rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[10px] font-bold uppercase text-zinc-400">
                      {payment.status}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-300">
                    Cliente: <strong>{customerName}</strong>
                    {payment.reference ? ` · Ref: ${payment.reference}` : ""}
                  </p>
                  <p className="text-[10px] text-zinc-500">
                    Registrado: {formatDateTime(payment.createdAt)}
                  </p>
                  {payment.reviewNote && (
                    <p className="text-[11px] text-zinc-400">
                      Nota: {payment.reviewNote}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {payment.receiptBlobPathname && (
                    <a
                      href={`/api/payments/${payment.id}/receipt`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-bold text-zinc-200 hover:text-white"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Ver archivo
                    </a>
                  )}
                  {payment.status === "pending" && (
                    <>
                      <form action={reviewPaymentAction}>
                        <input
                          type="hidden"
                          name="paymentId"
                          value={payment.id}
                        />
                        <input
                          type="hidden"
                          name="decision"
                          value="succeeded"
                        />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-600 cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Aprobar
                        </button>
                      </form>
                      <form action={reviewPaymentAction} className="flex gap-1.5">
                        <input
                          type="hidden"
                          name="paymentId"
                          value={payment.id}
                        />
                        <input type="hidden" name="decision" value="failed" />
                        <input
                          type="hidden"
                          name="reviewNote"
                          value="Comprobante no reflejado o ilegible. Sube una nueva captura o contáctanos."
                        />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-900 bg-rose-950/50 px-3 py-1.5 text-xs font-bold text-rose-300 transition hover:bg-rose-900 hover:text-white cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                          Rechazar
                        </button>
                      </form>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
