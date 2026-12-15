import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  Clock,
  MessageCircle,
  PackageSearch,
} from "lucide-react";
import {
  ORDER_STATUS_META,
  SCHEDULED_SLOT_LABELS,
  type OrderStatus,
} from "@/core/config/constants";
import { OrderStatusBadge } from "@/core/ui/status-badge";
import {
  formatDateOnly,
  formatDateTime,
  formatMxn,
} from "@/core/utils/format";
import { buildDirectWhatsAppUrl } from "@/modules/notifications/whatsapp";
import { getPublicOrderTracking } from "@/modules/orders/service";
import { getBusinessSettings } from "@/modules/settings/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Rastreo de Orden",
  robots: { index: false, follow: false },
};

const FLOW_STEPS: OrderStatus[] = [
  "pendiente",
  "cotizado",
  "agendado",
  "en_camino",
  "en_proceso",
  "completado",
];

export default async function RastreoOrdenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const [tracking, business] = await Promise.all([
    getPublicOrderTracking(token),
    getBusinessSettings(),
  ]);

  if (!tracking) notFound();

  const currentIdx = FLOW_STEPS.indexOf(tracking.status);
  const isCancelled = tracking.status === "cancelado";

  const waUrl = buildDirectWhatsAppUrl(
    business.whatsappPhone,
    `Hola ${business.businessName}, consulto sobre el seguimiento del folio ${tracking.folio}.`
  );

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-12">
      <div className="space-y-2 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-zinc-400">
          <PackageSearch className="h-3.5 w-3.5 text-[#dc2626]" />
          Seguimiento en vivo
        </span>
        <h1 className="text-2xl font-black uppercase tracking-tight text-white sm:text-3xl">
          Folio {tracking.folio}
        </h1>
        <p className="text-xs text-zinc-400">
          Hola {tracking.customerFirstName}, aquí puedes revisar el avance de tu
          solicitud.
        </p>
      </div>

      <section className="space-y-5 rounded-2xl border border-[#27272a] bg-[#16161a] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#27272a] pb-4">
          <div>
            <p className="text-xs font-bold text-white">
              {tracking.serviceName}
              {tracking.unitQuantity > 1 ? ` (×${tracking.unitQuantity})` : ""}
            </p>
            <p className="text-[11px] text-zinc-500">
              Creada el {formatDateTime(tracking.createdAt)}
            </p>
          </div>
          <OrderStatusBadge status={tracking.status} />
        </div>

        {/* Progress steps */}
        {!isCancelled && (
          <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {FLOW_STEPS.map((step, idx) => {
              const reached = currentIdx >= idx;
              return (
                <li
                  key={step}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-[11px] font-bold ${
                    reached
                      ? "border-emerald-800/80 bg-emerald-950/30 text-emerald-200"
                      : "border-zinc-800 bg-[#0c0c0e] text-zinc-600"
                  }`}
                >
                  <CheckCircle2
                    className={`h-3.5 w-3.5 shrink-0 ${
                      reached ? "text-emerald-400" : "text-zinc-700"
                    }`}
                  />
                  <span className="truncate">{ORDER_STATUS_META[step].shortLabel}</span>
                </li>
              );
            })}
          </ol>
        )}

        {tracking.scheduledDate && !isCancelled && (
          <div className="flex items-center gap-3 rounded-xl border border-indigo-900/70 bg-indigo-950/30 px-4 py-3 text-xs text-indigo-200">
            <Calendar className="h-4 w-4 shrink-0 text-indigo-400" />
            <span>
              Cita programada:{" "}
              <strong className="text-white">
                {formatDateOnly(tracking.scheduledDate)}
              </strong>
              {tracking.scheduledSlot
                ? ` · ${SCHEDULED_SLOT_LABELS[tracking.scheduledSlot]}`
                : ""}
            </span>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-[#27272a] pt-4 text-xs">
          <span className="text-zinc-400">Total actual de la orden</span>
          <span className="text-lg font-black text-white">
            {formatMxn(tracking.totalMxn)}{" "}
            <span className="font-mono text-[10px] text-zinc-500">MXN</span>
          </span>
        </div>

        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#25d366] py-3.5 text-xs font-black uppercase tracking-wider text-zinc-950 transition hover:bg-[#20ba56]"
        >
          <MessageCircle className="h-4 w-4" />
          ¿Dudas? Escríbenos por WhatsApp
        </a>
      </section>

      {tracking.history.length > 0 && (
        <section className="space-y-3 rounded-xl border border-[#27272a] bg-[#16161a] p-6">
          <h2 className="border-b border-[#27272a] pb-2 text-xs font-extrabold uppercase tracking-wider text-zinc-400">
            Actualizaciones recientes
          </h2>
          <ol className="space-y-3">
            {tracking.history.map((h) => (
              <li key={h.id} className="flex items-start gap-2.5 text-xs">
                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" />
                <div>
                  <span className="font-bold text-white">
                    {ORDER_STATUS_META[h.toStatus].label}
                  </span>
                  <span className="ml-2 text-[10px] text-zinc-500">
                    {formatDateTime(h.createdAt)}
                  </span>
                  {h.note && (
                    <p className="mt-0.5 text-[11px] text-zinc-400">{h.note}</p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      <p className="text-center text-[11px] text-zinc-500">
        Por privacidad, este enlace omite tu dirección exacta, correo y teléfono.{" "}
        <Link href="/perfil" className="font-bold text-red-400 hover:underline">
          Inicia sesión para ver la ficha completa
        </Link>
        .
      </p>
    </div>
  );
}
