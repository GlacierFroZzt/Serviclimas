import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ChevronLeft,
  Clock,
  FileDown,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
} from "lucide-react";
import { ORDER_STATUS_META } from "@/core/config/constants";
import { requireAdmin } from "@/core/security/guards";
import { LeafletMap } from "@/core/ui/leaflet-map";
import { OrderStatusBadge } from "@/core/ui/status-badge";
import {
  buildGoogleMapsUrl,
  formatDateTime,
  formatMxn,
  sanitizePhoneDigits,
  toMoneyNumber,
} from "@/core/utils/format";
import { AdminNav } from "@/modules/admin/components/admin-nav";
import { buildDirectWhatsAppUrl } from "@/modules/notifications/whatsapp";
import { AdminOrderForm } from "@/modules/orders/components/admin-order-form";
import { CopyTrackingButton } from "@/modules/orders/components/copy-tracking-button";
import { getOrderDetail } from "@/modules/orders/service";
import { countPendingReviews } from "@/modules/reviews/service";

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

  const [detail, pendingReviews] = await Promise.all([
    getOrderDetail({ orderId }),
    countPendingReviews(),
  ]);

  if (!detail) {
    notFound();
  }

  const { order, serviceName, customer, items, history } = detail;
  const phoneDigits = sanitizePhoneDigits(customer.phone);
  const waCustomerPhone =
    phoneDigits.length === 10 ? `52${phoneDigits}` : phoneDigits;
  const hasCoords = order.lat !== null && order.lng !== null;

  return (
    <div className="min-h-screen bg-[#09090b]">
      <AdminNav active="orders" pendingReviews={pendingReviews} />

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
                {waCustomerPhone && (
                  <a
                    href={buildDirectWhatsAppUrl(
                      waCustomerPhone,
                      `Hola ${customer.name}, te contactamos de SERVICLIMAS respecto a tu orden ${order.folio}.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-900 bg-emerald-950/50 px-3 py-2 text-[11px] font-bold text-emerald-300 transition hover:bg-emerald-900/60"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    WhatsApp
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
                productsSubtotalMxn: order.productsSubtotalMxn,
                serviceSubtotalMxn: order.serviceSubtotalMxn,
                extrasSubtotalMxn: order.extrasSubtotalMxn,
                discountMxn: order.discountMxn,
                internalNotes: order.internalNotes,
              }}
            />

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
