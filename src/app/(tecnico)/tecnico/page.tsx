import type { Metadata } from "next";
import Link from "next/link";
import {
  Calendar,
  ChevronRight,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
} from "lucide-react";
import { SCHEDULED_SLOT_LABELS } from "@/core/config/constants";
import { requireTechnician } from "@/core/security/guards";
import { OrderStatusBadge } from "@/core/ui/status-badge";
import {
  buildGoogleMapsUrl,
  buildWazeUrl,
  formatDateOnly,
  formatMxn,
  sanitizePhoneDigits,
  todayInLocalIso,
  toMoneyNumber,
} from "@/core/utils/format";
import { buildCustomerDirectWhatsAppUrl } from "@/modules/notifications/whatsapp";
import { listTechnicianOrders } from "@/modules/technicians/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mi Ruta | Portal Técnico",
};

export default async function TecnicoHomePage({
  searchParams,
}: {
  searchParams: Promise<{ fecha?: string }>;
}) {
  const user = await requireTechnician();
  const sp = await searchParams;
  const todayIso = todayInLocalIso();
  const dateIso =
    sp.fecha && /^\d{4}-\d{2}-\d{2}$/.test(sp.fecha) ? sp.fecha : todayIso;

  const { dayOrders, upcomingOrders } = await listTechnicianOrders({
    technicianId: user.id,
    isAdminView: user.role === "admin",
    dateIso,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-black uppercase tracking-tight text-white">
            Hola, {user.name.split(/\s+/)[0]}
          </h1>
          <p className="text-xs text-zinc-400">
            {user.role === "admin"
              ? "Vista administrador (todas las cuadrillas)"
              : "Ruta ordenada por bloque horario y cercanía"}
            .
          </p>
        </div>

        <form action="/tecnico" method="GET" className="flex items-center gap-2">
          <input
            type="date"
            name="fecha"
            defaultValue={dateIso}
            aria-label="Seleccionar fecha"
            className="input-oscuro text-xs"
          />
          <button
            type="submit"
            className="rounded-lg bg-zinc-800 px-3 py-2 text-xs font-bold text-white hover:bg-[#dc2626] cursor-pointer"
          >
            Ver
          </button>
        </form>
      </div>

      {/* Day route */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-1.5 border-b border-[#27272a] pb-2 text-xs font-extrabold uppercase tracking-widest text-zinc-300">
          <Calendar className="h-3.5 w-3.5 text-[#dc2626]" />
          {dateIso === todayIso ? "Ruta de hoy" : formatDateOnly(dateIso)} (
          {dayOrders.length})
        </h2>

        {dayOrders.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#27272a] bg-[#121215] py-12 text-center text-xs text-zinc-500">
            No hay órdenes asignadas para esta fecha.
          </div>
        ) : (
          <div className="space-y-4">
            {dayOrders.map((order, idx) => {
              const phoneDigits = sanitizePhoneDigits(order.customerPhone);
              const remaining = Math.max(
                0,
                toMoneyNumber(order.totalMxn) - toMoneyNumber(order.depositPaidMxn)
              );
              const hasCoords = order.lat !== null && order.lng !== null;

              return (
                <article
                  key={order.id}
                  className="space-y-4 rounded-2xl border border-[#27272a] bg-[#121215] p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#dc2626] font-mono text-xs font-black text-white">
                          {idx + 1}
                        </span>
                        <span className="font-mono text-xs font-extrabold text-white">
                          {order.folio}
                        </span>
                        <OrderStatusBadge status={order.status} compact />
                      </div>
                      <h3 className="text-base font-bold text-white">
                        {order.customerName}
                      </h3>
                      <p className="text-xs text-zinc-400">
                        {order.serviceName}
                        {order.unitQuantity > 1 ? ` (×${order.unitQuantity})` : ""}
                      </p>
                      {order.scheduledSlot && (
                        <p className="text-[11px] font-semibold text-indigo-300">
                          {SCHEDULED_SLOT_LABELS[order.scheduledSlot]}
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <span className="block text-[9px] uppercase text-zinc-500">
                        Saldo
                      </span>
                      <span className="font-mono text-sm font-black text-white">
                        {formatMxn(remaining)}
                      </span>
                    </div>
                  </div>

                  <p className="flex items-start gap-1.5 rounded-lg border border-zinc-800 bg-[#09090b] p-3 text-xs text-zinc-300">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#dc2626]" />
                    <span>{order.address}</span>
                  </p>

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
                          Maps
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
                            order.customerPhone,
                            `Hola ${order.customerName}, soy técnico de SERVICLIMAS respecto a tu orden ${order.folio}.`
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

                  <Link
                    href={`/tecnico/ordenes/${order.id}`}
                    className="btn-rojo-premium w-full rounded-xl py-3.5 text-xs font-extrabold uppercase tracking-wider"
                  >
                    <span>Abrir orden y evidencias</span>
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Upcoming */}
      {upcomingOrders.length > 0 && (
        <section className="space-y-3">
          <h2 className="border-b border-[#27272a] pb-2 text-xs font-extrabold uppercase tracking-widest text-zinc-400">
            Próximos días ({upcomingOrders.length})
          </h2>
          <div className="space-y-2">
            {upcomingOrders.map((o) => (
              <Link
                key={o.id}
                href={`/tecnico/ordenes/${o.id}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#27272a] bg-[#121215] p-4 transition hover:border-zinc-600"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-white">
                      {o.folio}
                    </span>
                    <span className="text-[11px] font-semibold text-indigo-300">
                      {formatDateOnly(o.scheduledDate)}
                      {o.scheduledSlot ? ` · ${o.scheduledSlot}` : ""}
                    </span>
                  </div>
                  <p className="truncate text-xs text-zinc-300">
                    {o.customerName} — {o.serviceName}
                  </p>
                  <p className="truncate text-[10px] text-zinc-500">{o.address}</p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
