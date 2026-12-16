import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  Clock,
  FileDown,
  MapPin,
  MessageCircle,
  Star,
} from "lucide-react";
import {
  ORDER_STATUS_META,
  SCHEDULED_SLOT_LABELS,
} from "@/core/config/constants";
import { requireUser } from "@/core/security/guards";
import { LeafletMap } from "@/core/ui/leaflet-map";
import { OrderStatusBadge } from "@/core/ui/status-badge";
import { PaymentStatusBadge } from "@/core/ui/payment-badge";
import {
  formatDateOnly,
  formatDateTime,
  formatMxn,
  toMoneyNumber,
} from "@/core/utils/format";
import { buildOrderWhatsAppUrl } from "@/modules/notifications/whatsapp";
import { CancelOrderForm } from "@/modules/orders/components/cancel-order-form";
import { CopyTrackingButton } from "@/modules/orders/components/copy-tracking-button";
import { getOrderDetail } from "@/modules/orders/service";
import { canClientCancelOrder } from "@/modules/orders/state-machine";
import { ClientPaymentPanel } from "@/modules/payments/components/client-payment-panel";
import { listPaymentsForOrder } from "@/modules/payments/service";
import { computePaymentSummary } from "@/modules/payments/summary";
import { getBusinessSettings } from "@/modules/settings/service";
import { EvidenceGallery } from "@/modules/technicians/components/evidence-gallery";
import { listEvidenceForOrder } from "@/modules/technicians/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Detalle de Orden",
};

export default async function DetalleOrdenPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const orderId = Number.parseInt(id, 10);
  if (!Number.isFinite(orderId) || orderId <= 0) {
    redirect("/perfil");
  }

  const user = await requireUser(`/login?redirect_url=/ordenes/${orderId}`);
  const [detail, business, orderPayments, evidence] = await Promise.all([
    getOrderDetail({ orderId, customerId: user.id }),
    getBusinessSettings(),
    listPaymentsForOrder(orderId),
    listEvidenceForOrder(orderId),
  ]);

  if (!detail) {
    notFound();
  }

  const { order, serviceName, customer, items, history } = detail;
  const paymentSummary = computePaymentSummary({
    orderTotalMxn: order.totalMxn,
    entries: orderPayments,
    depositPercent: business.depositPercent,
  });
  const productItem = items.find((i) => i.itemType === "product");
  const hasCoords = order.lat !== null && order.lng !== null;

  const whatsappUrl = buildOrderWhatsAppUrl({
    businessPhone: business.whatsappPhone,
    businessName: business.businessName,
    folio: order.folio,
    customerName: customer.name,
    accountType: customer.role,
    address: order.address,
    lat: order.lat,
    lng: order.lng,
    serviceName,
    productName: productItem?.name ?? null,
    siteSpecs: order.siteSpecs,
    totalMxn: toMoneyNumber(order.totalMxn),
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <div className="flex items-center justify-between">
        <Link
          href="/perfil"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-400 transition hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Volver a mis solicitudes
        </Link>
        <span className="rounded border border-red-900 bg-red-950/40 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-red-400">
          Ficha Oficial
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#27272a] pb-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-black uppercase tracking-tight text-white">
            Orden {order.folio}
          </h1>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            Generado el {formatDateTime(order.createdAt)} · {serviceName}
            {order.unitQuantity > 1 ? ` (×${order.unitQuantity})` : ""}
            {order.couponCode ? ` · Cupón ${order.couponCode}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PaymentStatusBadge status={order.paymentStatus} />
          <OrderStatusBadge status={order.status} />
        </div>
      </div>

      {/* Action bar: PDF & public tracking */}
      <div className="flex flex-wrap items-center gap-2">
        <a
          href={`/api/orders/${order.id}/pdf`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-[11px] font-bold text-zinc-200 transition hover:border-[#dc2626] hover:text-white"
        >
          <FileDown className="h-3.5 w-3.5 text-[#dc2626]" />
          <span>Descargar cotización PDF</span>
        </a>
        <CopyTrackingButton token={order.trackingToken} />
        {order.status === "completado" && (
          <Link
            href={`/resenas/orden/${order.trackingToken}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-800 bg-amber-950/40 px-3 py-2 text-[11px] font-bold text-amber-200 transition hover:bg-amber-900/50"
          >
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span>Dejar reseña verificada</span>
          </Link>
        )}
        {order.requiresInvoice && (
          <span className="inline-flex items-center gap-1 rounded-lg border border-blue-900 bg-blue-950/40 px-2.5 py-2 text-[10px] font-bold text-blue-300">
            <BadgeCheck className="h-3.5 w-3.5" />
            CFDI solicitado
          </span>
        )}
        {order.distanceKm && (
          <span className="rounded-lg border border-zinc-800 bg-[#16161a] px-3 py-2 font-mono text-[10px] text-zinc-400">
            Distancia: {order.distanceKm} km
          </span>
        )}
      </div>

      {order.siteSpecs.faultSymptom && (
        <div className="rounded-xl border border-amber-900/60 bg-amber-950/30 px-4 py-3 text-xs text-amber-200">
          <strong>Síntoma reportado:</strong> {order.siteSpecs.faultSymptom}
        </div>
      )}

      {/* Scheduled date */}
      {order.scheduledDate && (
        <div className="flex items-center gap-3 rounded-xl border border-indigo-900/70 bg-indigo-950/30 px-5 py-4 text-xs text-indigo-200">
          <Calendar className="h-5 w-5 shrink-0 text-indigo-400" />
          <div>
            <span className="block text-[10px] font-extrabold uppercase tracking-wider text-indigo-300">
              Fecha programada de visita
            </span>
            <strong className="text-sm text-white">
              {formatDateOnly(order.scheduledDate)}
            </strong>
            {order.scheduledSlot && (
              <span className="ml-2 text-indigo-300">
                · {SCHEDULED_SLOT_LABELS[order.scheduledSlot]}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Technical specs */}
      <section className="space-y-4 rounded-xl border border-[#27272a] bg-[#16161a] p-6">
        <h2 className="border-b border-[#27272a] pb-2 text-xs font-extrabold uppercase tracking-wider text-zinc-400">
          Especificaciones de instalación
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-[#27272a] bg-[#0c0c0e] p-3">
            <span className="block text-[10px] font-bold uppercase text-zinc-500">
              Piso del inmueble
            </span>
            <span className="mt-1 block text-xs font-semibold text-white">
              {order.siteSpecs.floorLabel}
            </span>
          </div>
          <div className="rounded-lg border border-[#27272a] bg-[#0c0c0e] p-3">
            <span className="block text-[10px] font-bold uppercase text-zinc-500">
              Preparación eléctrica
            </span>
            <span className="mt-1 block text-xs font-semibold text-white">
              {order.siteSpecs.electricalLabel}
            </span>
          </div>
          <div className="rounded-lg border border-[#27272a] bg-[#0c0c0e] p-3">
            <span className="block text-[10px] font-bold uppercase text-zinc-500">
              Montaje del motor
            </span>
            <span className="mt-1 block text-xs font-semibold text-white">
              {order.siteSpecs.mountLabel}
            </span>
          </div>
        </div>
        {order.siteSpecs.additionalNotes && (
          <div className="rounded-lg border border-[#27272a] bg-[#0c0c0e] p-4">
            <span className="block text-[10px] font-bold uppercase text-zinc-500">
              Notas añadidas
            </span>
            <p className="mt-1 text-xs italic leading-relaxed text-zinc-300">
              &ldquo;{order.siteSpecs.additionalNotes}&rdquo;
            </p>
          </div>
        )}
      </section>

      {/* Address & static map */}
      <section className="grid grid-cols-1 overflow-hidden rounded-xl border border-[#27272a] bg-[#16161a] md:grid-cols-12">
        <div className="flex flex-col justify-between gap-4 p-6 md:col-span-5">
          <div>
            <h2 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-zinc-400">
              Dirección de servicio
            </h2>
            <p className="text-xs font-medium leading-relaxed text-white sm:text-sm">
              {order.address}
            </p>
          </div>
          {hasCoords && (
            <div>
              <span className="block text-[10px] text-zinc-500">
                Coordenadas del pin:
              </span>
              <span className="font-mono text-xs text-zinc-400">
                {order.lat?.toFixed(6)}, {order.lng?.toFixed(6)}
              </span>
            </div>
          )}
        </div>

        <div className="h-[220px] border-t border-[#27272a] bg-[#0c0c0e] md:col-span-7 md:h-auto md:border-l md:border-t-0">
          {hasCoords && order.lat !== null && order.lng !== null ? (
            <LeafletMap lat={order.lat} lng={order.lng} zoom={15} />
          ) : (
            <div className="flex h-full flex-col items-center justify-center p-4 text-center text-xs text-zinc-500">
              <MapPin className="mb-1 h-5 w-5 text-zinc-600" />
              Sin coordenadas GPS registradas
            </div>
          )}
        </div>
      </section>

      {/* Line items & total */}
      <section className="space-y-4 rounded-xl border border-[#27272a] bg-[#16161a] p-6">
        <h2 className="border-b border-[#27272a] pb-2 text-xs font-extrabold uppercase tracking-wider text-zinc-400">
          Desglose de conceptos
        </h2>
        <ul className="space-y-2 text-xs">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-4 text-zinc-300"
            >
              <span>
                {item.name}
                {item.quantity > 1 ? ` × ${item.quantity}` : ""}
              </span>
              <span className="font-mono font-semibold text-white">
                {formatMxn(toMoneyNumber(item.unitPriceMxn) * item.quantity)}
              </span>
            </li>
          ))}
        </ul>

        <div className="space-y-1 border-t border-[#27272a] pt-3 text-xs text-zinc-400">
          <div className="flex justify-between">
            <span>Subtotal equipos</span>
            <span className="font-mono">{formatMxn(order.productsSubtotalMxn)}</span>
          </div>
          <div className="flex justify-between">
            <span>Servicio base</span>
            <span className="font-mono">{formatMxn(order.serviceSubtotalMxn)}</span>
          </div>
          <div className="flex justify-between">
            <span>Extras / maniobras</span>
            <span className="font-mono">{formatMxn(order.extrasSubtotalMxn)}</span>
          </div>
          {toMoneyNumber(order.discountMxn) > 0 && (
            <div className="flex justify-between text-emerald-400">
              <span>Descuento</span>
              <span className="font-mono">-{formatMxn(order.discountMxn)}</span>
            </div>
          )}
        </div>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-[#27272a] pt-4 sm:flex-row">
          <div className="text-center sm:text-left">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Total {order.status === "pendiente" ? "estimado" : "actual"}
            </span>
            <span className="text-2xl font-black text-white">
              {formatMxn(order.totalMxn)}{" "}
              <span className="font-mono text-[10px] text-zinc-500">MXN</span>
            </span>
            <span className="mt-0.5 block text-[10px] text-zinc-500">
              *Sujeto a ajustes por materiales adicionales autorizados en obra.
            </span>
          </div>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#25d366] px-6 py-4 text-xs font-black uppercase tracking-wider text-zinc-950 shadow-lg transition hover:bg-[#20ba56] sm:w-auto"
          >
            <MessageCircle className="h-4 w-4" />
            Contactar por WhatsApp
          </a>
        </div>
      </section>

      {/* Payments & SPEI receipt upload */}
      <ClientPaymentPanel
        orderId={order.id}
        folio={order.folio}
        canUpload={order.status !== "cancelado" && order.paymentStatus !== "paid"}
        summary={paymentSummary}
        depositPercent={business.depositPercent}
        bank={{
          bankName: business.bankName,
          bankAccountHolder: business.bankAccountHolder,
          bankClabe: business.bankClabe,
          bankAccountNumber: business.bankAccountNumber,
          paymentInstructions: business.paymentInstructions,
        }}
        businessName={business.businessName}
        businessWhatsApp={business.whatsappPhone}
        payments={orderPayments.map((p) => ({
          id: p.id,
          provider: p.provider,
          amountMxn: p.amountMxn,
          reference: p.reference,
          hasReceipt: Boolean(p.receiptBlobPathname),
          status: p.status,
          reviewNote: p.reviewNote,
          createdAt: p.createdAt.toISOString(),
        }))}
      />

      {/* Evidence & signature gallery */}
      {evidence.length > 0 && (
        <section className="space-y-3 rounded-xl border border-[#27272a] bg-[#16161a] p-6">
          <h2 className="border-b border-[#27272a] pb-2 text-xs font-extrabold uppercase tracking-wider text-zinc-400">
            Evidencias y firma del servicio ({evidence.length})
          </h2>
          <EvidenceGallery items={evidence} />
        </section>
      )}

      {/* Cancellation */}
      {canClientCancelOrder(order.status) && <CancelOrderForm orderId={order.id} />}

      {order.status === "cancelado" && order.cancellationReason && (
        <div className="rounded-xl border border-rose-900/60 bg-rose-950/30 p-4 text-xs text-rose-200">
          <strong>Motivo de cancelación:</strong> {order.cancellationReason}
        </div>
      )}

      {/* Timeline */}
      {history.length > 0 && (
        <section className="space-y-3 rounded-xl border border-[#27272a] bg-[#16161a] p-6">
          <h2 className="border-b border-[#27272a] pb-2 text-xs font-extrabold uppercase tracking-wider text-zinc-400">
            Historial de movimientos
          </h2>
          <ol className="space-y-3">
            {history.map((h) => (
              <li key={h.id} className="flex items-start gap-3 text-xs">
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
    </div>
  );
}
