import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  CheckCircle2,
  ChevronLeft,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Play,
  Truck,
} from "lucide-react";
import { SCHEDULED_SLOT_LABELS } from "@/core/config/constants";
import { requireTechnician } from "@/core/security/guards";
import { LeafletMap } from "@/core/ui/leaflet-map";
import { OrderStatusBadge } from "@/core/ui/status-badge";
import {
  buildGoogleMapsUrl,
  buildWazeUrl,
  formatDateOnly,
  formatMxn,
  sanitizePhoneDigits,
  toMoneyNumber,
} from "@/core/utils/format";
import { buildCustomerDirectWhatsAppUrl } from "@/modules/notifications/whatsapp";
import { getOrderDetail } from "@/modules/orders/service";
import { getActivePricingCatalog } from "@/modules/pricing/service";
import { technicianAdvanceStatusAction } from "@/modules/technicians/actions";
import { EvidenceGallery } from "@/modules/technicians/components/evidence-gallery";
import { EvidenceUploader } from "@/modules/technicians/components/evidence-uploader";
import { ExtraMaterialForm } from "@/modules/technicians/components/extra-material-form";
import { SignaturePad } from "@/modules/technicians/components/signature-pad";
import { listEvidenceForOrder } from "@/modules/technicians/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Orden en Campo | Portal Técnico",
};

export default async function TecnicoOrdenDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await requireTechnician();
  const { id } = await params;
  const orderId = Number.parseInt(id, 10);
  if (!Number.isFinite(orderId) || orderId <= 0) {
    redirect("/tecnico");
  }

  const [detail, evidence, pricing] = await Promise.all([
    getOrderDetail({ orderId }),
    listEvidenceForOrder(orderId),
    getActivePricingCatalog(),
  ]);

  if (!detail) notFound();
  if (actor.role !== "admin" && detail.order.technicianId !== actor.id) {
    notFound();
  }

  const { order, serviceName, customer, items } = detail;
  const phoneDigits = sanitizePhoneDigits(customer.phone);
  const hasCoords = order.lat !== null && order.lng !== null;
  const remaining = Math.max(
    0,
    toMoneyNumber(order.totalMxn) - toMoneyNumber(order.depositPaidMxn)
  );
  const isClosed = order.status === "completado" || order.status === "cancelado";

  return (
    <div className="space-y-6 pb-12">
      <div>
        <Link
          href="/tecnico"
          className="mb-2 inline-flex items-center gap-1 text-xs font-bold text-zinc-400 hover:text-white"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Volver a mi ruta
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-black uppercase tracking-tight text-white">
              {order.folio}
            </h1>
            <p className="text-xs text-zinc-400">
              {serviceName}
              {order.unitQuantity > 1 ? ` (×${order.unitQuantity})` : ""}
            </p>
          </div>
          <OrderStatusBadge status={order.status} />
        </div>
      </div>

      {/* Primary status advance CTA */}
      {!isClosed && (
        <section className="space-y-2 rounded-2xl border border-[#27272a] bg-[#121215] p-4">
          <span className="block text-[10px] font-extrabold uppercase tracking-widest text-zinc-400">
            Avanzar trabajo
          </span>
          {(order.status === "agendado" || order.status === "cotizado") && (
            <form action={technicianAdvanceStatusAction}>
              <input type="hidden" name="orderId" value={order.id} />
              <input type="hidden" name="nextStatus" value="en_camino" />
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-600 py-4 text-xs font-black uppercase tracking-wider text-zinc-950 transition hover:bg-amber-500 cursor-pointer"
              >
                <Truck className="h-4 w-4" />
                Iniciar traslado (En camino)
              </button>
            </form>
          )}
          {order.status === "en_camino" && (
            <form action={technicianAdvanceStatusAction}>
              <input type="hidden" name="orderId" value={order.id} />
              <input type="hidden" name="nextStatus" value="en_proceso" />
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 py-4 text-xs font-black uppercase tracking-wider text-white transition hover:bg-orange-500 cursor-pointer"
              >
                <Play className="h-4 w-4" />
                Llegué — Iniciar trabajo
              </button>
            </form>
          )}
          {order.status === "en_proceso" && (
            <form action={technicianAdvanceStatusAction}>
              <input type="hidden" name="orderId" value={order.id} />
              <input type="hidden" name="nextStatus" value="completado" />
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-4 text-xs font-black uppercase tracking-wider text-white transition hover:bg-emerald-500 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" />
                Marcar servicio completado
              </button>
              <p className="mt-2 text-center text-[10px] text-zinc-500">
                Al completar una instalación se registra el equipo automáticamente en
                &ldquo;Mis Equipos&rdquo; del cliente.
              </p>
            </form>
          )}
        </section>
      )}

      {/* Customer & navigation */}
      <section className="space-y-4 rounded-2xl border border-[#27272a] bg-[#121215] p-5">
        <div>
          <h2 className="text-base font-bold text-white">{customer.name}</h2>
          {customer.companyName && (
            <p className="text-xs text-zinc-400">{customer.companyName}</p>
          )}
          {order.scheduledDate && (
            <p className="mt-1 text-xs font-semibold text-indigo-300">
              {formatDateOnly(order.scheduledDate)}
              {order.scheduledSlot
                ? ` · ${SCHEDULED_SLOT_LABELS[order.scheduledSlot]}`
                : ""}
            </p>
          )}
          <p className="mt-2 flex items-start gap-1.5 text-xs text-zinc-300">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#dc2626]" />
            <span>{order.address}</span>
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {hasCoords && order.lat !== null && order.lng !== null && (
            <>
              <a
                href={buildGoogleMapsUrl(order.lat, order.lng)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-blue-900 bg-blue-950/50 px-3 py-2.5 text-[11px] font-bold text-blue-200"
              >
                <Navigation className="h-3.5 w-3.5" />
                Google Maps
              </a>
              <a
                href={buildWazeUrl(order.lat, order.lng)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-cyan-900 bg-cyan-950/50 px-3 py-2.5 text-[11px] font-bold text-cyan-200"
              >
                <Navigation className="h-3.5 w-3.5" />
                Waze
              </a>
            </>
          )}
          {phoneDigits && (
            <>
              <a
                href={`tel:${phoneDigits}`}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-800 px-3 py-2.5 text-[11px] font-bold text-white"
              >
                <Phone className="h-3.5 w-3.5" />
                Llamar
              </a>
              <a
                href={buildCustomerDirectWhatsAppUrl(
                  customer.phone,
                  `Hola ${customer.name}, vamos en camino para tu servicio de SERVICLIMAS (folio ${order.folio}).`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-900 bg-emerald-950/50 px-3 py-2.5 text-[11px] font-bold text-emerald-200"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
            </>
          )}
        </div>

        {hasCoords && order.lat !== null && order.lng !== null && (
          <div className="h-[190px] overflow-hidden rounded-xl border border-zinc-800">
            <LeafletMap lat={order.lat} lng={order.lng} zoom={15} />
          </div>
        )}
      </section>

      {/* Specs & notes */}
      <section className="space-y-3 rounded-2xl border border-[#27272a] bg-[#121215] p-5 text-xs">
        <h2 className="border-b border-[#27272a] pb-2 font-extrabold uppercase tracking-wider text-zinc-400">
          Detalles técnicos y notas
        </h2>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div className="rounded-lg bg-[#09090b] p-3">
            <span className="block text-[10px] text-zinc-500">Piso</span>
            <strong className="text-white">{order.siteSpecs.floorLabel}</strong>
          </div>
          <div className="rounded-lg bg-[#09090b] p-3">
            <span className="block text-[10px] text-zinc-500">Eléctrica</span>
            <strong className="text-white">{order.siteSpecs.electricalLabel}</strong>
          </div>
          <div className="rounded-lg bg-[#09090b] p-3">
            <span className="block text-[10px] text-zinc-500">Condensador</span>
            <strong className="text-white">{order.siteSpecs.mountLabel}</strong>
          </div>
        </div>
        {order.siteSpecs.faultSymptom && (
          <p className="rounded-lg border border-amber-900 bg-amber-950/30 p-3 text-amber-200">
            <strong>Síntoma:</strong> {order.siteSpecs.faultSymptom}
          </p>
        )}
        {order.siteSpecs.additionalNotes && (
          <p className="rounded-lg bg-[#09090b] p-3 italic text-zinc-300">
            Cliente: &ldquo;{order.siteSpecs.additionalNotes}&rdquo;
          </p>
        )}
        {order.internalNotes && (
          <p className="rounded-lg border border-indigo-900/60 bg-indigo-950/30 p-3 text-indigo-200">
            <strong>Nota interna:</strong> {order.internalNotes}
          </p>
        )}
      </section>

      {/* Items & balance + extra materials */}
      <section className="space-y-4 rounded-2xl border border-[#27272a] bg-[#121215] p-5">
        <div className="flex items-center justify-between border-b border-[#27272a] pb-2">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-zinc-400">
            Conceptos y saldo
          </h2>
          <span className="font-mono text-xs font-black text-white">
            Saldo: {formatMxn(remaining)}
          </span>
        </div>
        <ul className="space-y-1.5 text-xs">
          {items.map((item) => (
            <li key={item.id} className="flex justify-between gap-2 text-zinc-300">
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
        <div className="flex justify-between border-t border-zinc-800 pt-2 text-xs text-zinc-400">
          <span>Total: {formatMxn(order.totalMxn)}</span>
          <span>Pagado: {formatMxn(order.depositPaidMxn)}</span>
        </div>
        {!isClosed && (
          <ExtraMaterialForm
            orderId={order.id}
            presets={pricing.extraRules.map((r) => ({
              code: r.code,
              label: r.label,
              amountMxn: r.amountMxn,
            }))}
          />
        )}
      </section>

      {/* Evidence upload, signature pad, gallery */}
      <section className="space-y-4 rounded-2xl border border-[#27272a] bg-[#121215] p-5">
        <h2 className="border-b border-[#27272a] pb-2 text-xs font-extrabold uppercase tracking-wider text-zinc-400">
          Evidencias y firma ({evidence.length})
        </h2>
        <EvidenceGallery items={evidence} />
        {order.status !== "cancelado" && (
          <div className="grid grid-cols-1 gap-4 pt-2">
            <EvidenceUploader orderId={order.id} />
            <SignaturePad orderId={order.id} />
          </div>
        )}
      </section>
    </div>
  );
}
