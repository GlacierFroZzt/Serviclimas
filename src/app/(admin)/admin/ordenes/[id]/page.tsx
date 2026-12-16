import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  Check,
  ChevronLeft,
  Clock,
  FileDown,
  FileText,
  HardHat,
  Landmark,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  X,
} from "lucide-react";
import {
  ORDER_STATUS_META,
  SCHEDULED_SLOT_LABELS,
} from "@/core/config/constants";
import { requireAdmin } from "@/core/security/guards";
import { LeafletMap } from "@/core/ui/leaflet-map";
import { OrderStatusBadge } from "@/core/ui/status-badge";
import { PaymentStatusBadge } from "@/core/ui/payment-badge";
import {
  buildGoogleMapsUrl,
  formatDateOnly,
  formatDateTime,
  formatMxn,
  sanitizePhoneDigits,
  toMoneyNumber,
} from "@/core/utils/format";
import { AdminNav } from "@/modules/admin/components/admin-nav";
import { getAdminNavCounts } from "@/modules/admin/service";
import { buildAdminStatusWhatsAppUrl } from "@/modules/notifications/whatsapp";
import { AdminOrderForm } from "@/modules/orders/components/admin-order-form";
import { CopyTrackingButton } from "@/modules/orders/components/copy-tracking-button";
import { getOrderDetail } from "@/modules/orders/service";
import { reviewPaymentAction } from "@/modules/payments/actions";
import { ManualPaymentForm } from "@/modules/payments/components/manual-payment-form";
import { listPaymentsForOrder } from "@/modules/payments/service";
import { computePaymentSummary } from "@/modules/payments/summary";
import { getBusinessSettings } from "@/modules/settings/service";
import { EvidenceGallery } from "@/modules/technicians/components/evidence-gallery";
import {
  listActiveTechnicians,
  listEvidenceForOrder,
} from "@/modules/technicians/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Gestionar Orden | Admin",
};

export default async function AdminOrdenDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const orderId = Number.parseInt(id, 10);
  if (!Number.isFinite(orderId) || orderId <= 0) {
    redirect("/admin/ordenes");
  }

  const [detail, navCounts, orderPayments, business, technicians, evidence] =
    await Promise.all([
      getOrderDetail({ orderId }),
      getAdminNavCounts(),
      listPaymentsForOrder(orderId),
      getBusinessSettings(),
      listActiveTechnicians(),
      listEvidenceForOrder(orderId),
    ]);

  if (!detail) {
    notFound();
  }

  const { order, serviceName, technicianName, customer, items, history } = detail;
  const technicianOptions = technicians.map((t) => ({ id: t.id, name: t.name }));
  if (
    order.technicianId &&
    technicianName &&
    !technicianOptions.some((t) => t.id === order.technicianId)
  ) {
    technicianOptions.push({
      id: order.technicianId,
      name: `${technicianName} (no disponible)`,
    });
  }
  const phoneDigits = sanitizePhoneDigits(customer.phone);
  const hasCoords = order.lat !== null && order.lng !== null;
  const paymentSummary = computePaymentSummary({
    orderTotalMxn: order.totalMxn,
    entries: orderPayments,
    depositPercent: business.depositPercent,
  });
  const scheduledLabel = order.scheduledDate
    ? `${formatDateOnly(order.scheduledDate)}${
        order.scheduledSlot
          ? ` (${SCHEDULED_SLOT_LABELS[order.scheduledSlot]})`
          : ""
      }`
    : null;

  return (
    <div className="min-h-screen bg-[#09090b]">
      <AdminNav active="orders" {...navCounts} />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/admin/ordenes"
              className="mb-1 inline-flex items-center gap-1 text-xs font-bold text-zinc-400 transition hover:text-white"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Volver al listado
            </Link>
            <h1 className="text-xl font-black uppercase tracking-tight text-white">
              Folio {order.folio}
            </h1>
            <p className="text-[11px] text-zinc-500">
              {serviceName}
              {order.unitQuantity > 1 ? ` (×${order.unitQuantity})` : ""} · Creado{" "}
              {formatDateTime(order.createdAt)}
              {order.distanceKm ? ` · ${order.distanceKm} km` : ""}
              {order.couponCode ? ` · Cupón ${order.couponCode}` : ""}
              {technicianName ? ` · Técnico: ${technicianName}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`/api/orders/${order.id}/pdf`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-[11px] font-bold text-zinc-200 transition hover:border-[#dc2626] hover:text-white"
            >
              <FileDown className="h-3.5 w-3.5 text-[#dc2626]" />
              PDF
            </a>
            <CopyTrackingButton token={order.trackingToken} />
            <PaymentStatusBadge status={order.paymentStatus} />
            <OrderStatusBadge status={order.status} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: customer, technical specs, items, map */}
          <div className="space-y-6 lg:col-span-6">
            <section className="space-y-4 rounded-xl border border-[#27272a] bg-[#121215] p-5">
              <div className="border-b border-[#27272a] pb-3">
                <span className="block text-[10px] font-black uppercase tracking-wider text-red-500">
                  Ficha del cliente ({customer.role})
                </span>
                <h2 className="mt-0.5 text-base font-bold text-white">
                  {customer.name}
                </h2>
                {customer.companyName && (
                  <p className="text-xs text-zinc-300">{customer.companyName}</p>
                )}
                <p className="mt-0.5 text-xs text-zinc-400">{customer.email}</p>
                <p className="mt-2 flex items-start gap-1.5 text-xs text-zinc-300">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" />
                  <span>{order.address}</span>
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {phoneDigits && (
                  <a
                    href={`tel:${phoneDigits}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-800 px-3 py-2 text-[11px] font-bold text-white transition hover:bg-zinc-700"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    Llamar ({customer.phone})
                  </a>
                )}
                {phoneDigits && (
                  <a
                    href={buildAdminStatusWhatsAppUrl({
                      customerPhone: customer.phone,
                      customerName: customer.name,
                      businessName: business.businessName,
                      folio: order.folio,
                      statusLabel: ORDER_STATUS_META[order.status].label,
                      totalMxn: paymentSummary.totalMxn,
                      remainingMxn: paymentSummary.remainingMxn,
                      scheduledLabel,
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-900 bg-emerald-950/50 px-3 py-2 text-[11px] font-bold text-emerald-300 transition hover:bg-emerald-900/60"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Notificar estatus (WhatsApp)
                  </a>
                )}
                {hasCoords && order.lat !== null && order.lng !== null && (
                  <a
                    href={buildGoogleMapsUrl(order.lat, order.lng)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-900 bg-blue-950/50 px-3 py-2 text-[11px] font-bold text-blue-300 transition hover:bg-blue-900/60"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    Abrir en Maps
                  </a>
                )}
              </div>
            </section>

            {order.requiresInvoice && (
              <section className="space-y-2 rounded-xl border border-blue-900/70 bg-blue-950/20 p-5 text-xs">
                <h2 className="flex items-center gap-1.5 border-b border-blue-900/50 pb-2 text-xs font-extrabold uppercase tracking-wider text-blue-300">
                  <FileText className="h-3.5 w-3.5" />
                  Factura CFDI solicitada
                </h2>
                {customer.rfc ? (
                  <dl className="grid grid-cols-1 gap-1.5 text-[11px] sm:grid-cols-2">
                    <div>
                      <dt className="text-zinc-500">Razón social</dt>
                      <dd className="font-semibold text-white">
                        {customer.companyName || customer.name}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-zinc-500">RFC</dt>
                      <dd className="font-mono font-bold text-white">
                        {customer.rfc}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-zinc-500">Régimen fiscal</dt>
                      <dd className="text-zinc-200">
                        {customer.fiscalRegime || "Por confirmar"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-zinc-500">Uso CFDI / CP</dt>
                      <dd className="font-mono text-zinc-200">
                        {customer.cfdiUse || "—"} · CP{" "}
                        {customer.fiscalZipCode || "—"}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-zinc-500">Correo factura</dt>
                      <dd className="text-zinc-200">
                        {customer.billingEmail || customer.email}
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className="text-amber-200">
                    El cliente marcó que requiere factura, pero aún no ha
                    capturado su RFC en su perfil.
                  </p>
                )}
              </section>
            )}

            {/* Technical specs (previously missing in PHP admin_editar!) */}
            <section className="space-y-3 rounded-xl border border-[#27272a] bg-[#121215] p-5">
              <h2 className="border-b border-[#27272a] pb-2 text-xs font-extrabold uppercase tracking-wider text-zinc-400">
                Especificaciones técnicas del sitio
              </h2>
              <dl className="space-y-2 text-xs">
                <div className="flex justify-between gap-4">
                  <dt className="text-zinc-500">Piso:</dt>
                  <dd className="text-right font-semibold text-white">
                    {order.siteSpecs.floorLabel}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-zinc-500">Preparación eléctrica:</dt>
                  <dd className="text-right font-semibold text-white">
                    {order.siteSpecs.electricalLabel}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-zinc-500">Montaje del motor:</dt>
                  <dd className="text-right font-semibold text-white">
                    {order.siteSpecs.mountLabel}
                  </dd>
                </div>
                {order.siteSpecs.faultSymptom && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-zinc-500">Síntoma reportado:</dt>
                    <dd className="text-right font-semibold text-amber-300">
                      {order.siteSpecs.faultSymptom}
                    </dd>
                  </div>
                )}
                {order.siteSpecs.outOfStandardCoverage && (
                  <div className="rounded border border-amber-800 bg-amber-950/40 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200">
                    Ubicación fuera del radio de cobertura estándar ({order.distanceKm} km).
                  </div>
                )}
              </dl>
              {order.siteSpecs.additionalNotes && (
                <div className="rounded-lg border border-[#27272a] bg-[#09090b] p-3 text-xs italic text-zinc-300">
                  &ldquo;{order.siteSpecs.additionalNotes}&rdquo;
                </div>
              )}
            </section>

            {/* Line items */}
            <section className="space-y-3 rounded-xl border border-[#27272a] bg-[#121215] p-5">
              <h2 className="border-b border-[#27272a] pb-2 text-xs font-extrabold uppercase tracking-wider text-zinc-400">
                Conceptos originales cotizados
              </h2>
              <ul className="space-y-2 text-xs">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 text-zinc-300"
                  >
                    <span>
                      <span className="mr-1.5 rounded bg-zinc-800 px-1.5 py-0.5 text-[9px] font-bold uppercase text-zinc-400">
                        {item.itemType}
                      </span>
                      {item.name}
                      {item.quantity > 1 ? ` × ${item.quantity}` : ""}
                    </span>
                    <span className="font-mono font-semibold text-white">
                      {formatMxn(toMoneyNumber(item.unitPriceMxn) * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            {hasCoords && order.lat !== null && order.lng !== null && (
              <div className="h-[220px] overflow-hidden rounded-xl border border-[#27272a]">
                <LeafletMap lat={order.lat} lng={order.lng} zoom={15} />
              </div>
            )}
          </div>

          {/* Right: edit form + timeline */}
          <div className="space-y-6 lg:col-span-6">
            <AdminOrderForm
              order={{
                id: order.id,
                status: order.status,
                scheduledDate: order.scheduledDate,
                scheduledSlot: order.scheduledSlot,
                technicianId: order.technicianId,
                productsSubtotalMxn: order.productsSubtotalMxn,
                serviceSubtotalMxn: order.serviceSubtotalMxn,
                extrasSubtotalMxn: order.extrasSubtotalMxn,
                discountMxn: order.discountMxn,
                internalNotes: order.internalNotes,
              }}
              technicians={technicianOptions}
            />

            {/* Admin payments section */}
            <section className="space-y-4 rounded-xl border border-[#27272a] bg-[#121215] p-5">
              <div className="flex items-center justify-between border-b border-[#27272a] pb-2">
                <h2 className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-zinc-300">
                  <Landmark className="h-3.5 w-3.5 text-[#dc2626]" />
                  Pagos ({formatMxn(paymentSummary.paidMxn)} /{" "}
                  {formatMxn(paymentSummary.totalMxn)})
                </h2>
                <span className="font-mono text-[11px] font-bold text-zinc-400">
                  Saldo: {formatMxn(paymentSummary.remainingMxn)}
                </span>
              </div>

              {orderPayments.length > 0 && (
                <ul className="space-y-2">
                  {orderPayments.map((p) => (
                    <li
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-[#09090b] p-3 text-xs"
                    >
                      <div>
                        <span className="font-mono font-bold text-white">
                          {formatMxn(p.amountMxn)}
                        </span>
                        <span className="ml-1.5 text-[10px] uppercase text-zinc-500">
                          {p.provider === "transfer" ? "SPEI" : "Efectivo"} ·{" "}
                          {p.status}
                        </span>
                        <p className="text-[10px] text-zinc-500">
                          {formatDateTime(p.createdAt)}
                          {p.reference ? ` · Ref: ${p.reference}` : ""}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {p.receiptBlobPathname && (
                          <a
                            href={`/api/payments/${p.id}/receipt`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-[10px] font-bold text-zinc-200 hover:text-white"
                          >
                            <FileText className="h-3 w-3" />
                            Ver
                          </a>
                        )}
                        {p.status === "pending" && (
                          <>
                            <form action={reviewPaymentAction}>
                              <input type="hidden" name="paymentId" value={p.id} />
                              <input
                                type="hidden"
                                name="decision"
                                value="succeeded"
                              />
                              <button
                                type="submit"
                                className="inline-flex items-center gap-1 rounded bg-emerald-700 px-2 py-1 text-[10px] font-bold text-white hover:bg-emerald-600 cursor-pointer"
                              >
                                <Check className="h-3 w-3" />
                                Aprobar
                              </button>
                            </form>
                            <form action={reviewPaymentAction}>
                              <input type="hidden" name="paymentId" value={p.id} />
                              <input type="hidden" name="decision" value="failed" />
                              <input
                                type="hidden"
                                name="reviewNote"
                                value="Comprobante rechazado por administración."
                              />
                              <button
                                type="submit"
                                className="inline-flex items-center gap-1 rounded bg-rose-800 px-2 py-1 text-[10px] font-bold text-white hover:bg-rose-700 cursor-pointer"
                              >
                                <X className="h-3 w-3" />
                                Rechazar
                              </button>
                            </form>
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <ManualPaymentForm
                orderId={order.id}
                suggestedAmount={paymentSummary.remainingMxn}
              />
            </section>

            {/* Field evidence & signature */}
            <section className="space-y-3 rounded-xl border border-[#27272a] bg-[#121215] p-5">
              <div className="flex items-center justify-between border-b border-[#27272a] pb-2">
                <h2 className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-zinc-400">
                  <HardHat className="h-3.5 w-3.5 text-[#dc2626]" />
                  Evidencias y firma ({evidence.length})
                </h2>
                <Link
                  href={`/tecnico/ordenes/${order.id}`}
                  className="text-[11px] font-bold text-red-400 hover:underline"
                >
                  Subir en vista campo →
                </Link>
              </div>
              <EvidenceGallery items={evidence} />
            </section>

            {history.length > 0 && (
              <section className="space-y-3 rounded-xl border border-[#27272a] bg-[#121215] p-5">
                <h2 className="border-b border-[#27272a] pb-2 text-xs font-extrabold uppercase tracking-wider text-zinc-400">
                  Historial de cambios
                </h2>
                <ol className="space-y-3">
                  {history.map((h) => (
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
                          <p className="mt-0.5 text-[11px] text-zinc-400">
                            {h.note}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
