import Link from "next/link";
import { Calendar, Check, ChevronLeft, ChevronRight, MapPin, UserCheck, Users } from "lucide-react";
import { SCHEDULED_SLOTS } from "@/core/config/constants";
import { OrderStatusBadge } from "@/core/ui/status-badge";
import { cn } from "@/core/utils/cn";
import { assignOrderScheduleAction } from "@/modules/scheduling/actions";
import {
  formatMonthHeading,
  formatShortDayLabel,
  isSundayIso,
} from "@/modules/scheduling/availability";
import type { AgendaOrderDto } from "@/modules/scheduling/service";

interface TechnicianOption {
  id: string;
  name: string;
  phone: string;
}

interface AgendaBoardProps {
  view: "semana" | "mes";
  anchorDate: string;
  todayIso: string;
  prevDate: string;
  nextDate: string;
  dates: string[];
  activeYearMonth?: string;
  capacityPerSlot: number;
  technicians: TechnicianOption[];
  scheduledOrders: AgendaOrderDto[];
  pendingDispatch: AgendaOrderDto[];
}

function OrderDispatchForm({
  order,
  technicians,
  compact = false,
}: {
  order: AgendaOrderDto;
  technicians: TechnicianOption[];
  compact?: boolean;
}) {
  return (
    <form
      action={assignOrderScheduleAction}
      className={cn(
        "flex flex-wrap items-center gap-1.5",
        compact ? "mt-2" : "mt-2.5"
      )}
    >
      <input type="hidden" name="orderId" value={order.id} />
      <input
        type="date"
        name="scheduledDate"
        defaultValue={order.scheduledDate ?? ""}
        aria-label="Fecha"
        className="input-oscuro h-7 px-1.5 text-[10px]"
      />
      <select
        name="scheduledSlot"
        defaultValue={order.scheduledSlot ?? ""}
        aria-label="Bloque"
        className="input-oscuro h-7 px-1.5 text-[10px]"
      >
        <option value="">Bloque</option>
        {SCHEDULED_SLOTS.map((slot) => (
          <option key={slot} value={slot}>
            {slot === "manana" ? "Mañana" : "Tarde"}
          </option>
        ))}
      </select>
      <select
        name="technicianId"
        defaultValue={order.technicianId ?? ""}
        aria-label="Técnico"
        className="input-oscuro h-7 max-w-[130px] px-1.5 text-[10px]"
      >
        <option value="">Sin técnico</option>
        {technicians.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
          </option>
        ))}
      </select>
      <button
        type="submit"
        className="inline-flex h-7 items-center gap-1 rounded bg-[#dc2626] px-2 text-[10px] font-bold text-white transition hover:bg-red-700 cursor-pointer"
        title="Guardar asignación"
      >
        <Check className="h-3 w-3" />
        <span>Guardar</span>
      </button>
    </form>
  );
}

export function AgendaBoard({
  view,
  anchorDate,
  todayIso,
  prevDate,
  nextDate,
  dates,
  activeYearMonth,
  capacityPerSlot,
  technicians,
  scheduledOrders,
  pendingDispatch,
}: AgendaBoardProps) {
  const byDate = new Map<string, AgendaOrderDto[]>();
  for (const order of scheduledOrders) {
    if (!order.scheduledDate) continue;
    const list = byDate.get(order.scheduledDate) ?? [];
    list.push(order);
    byDate.set(order.scheduledDate, list);
  }

  return (
    <div className="space-y-8">
      {/* Header controls */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2 text-lg font-black uppercase tracking-tight text-white">
            <Calendar className="h-5 w-5 text-[#dc2626]" />
            Agenda de cuadrillas
          </h1>
          <p className="mt-0.5 text-xs text-zinc-400">
            Capacidad sugerida:{" "}
            <strong className="text-white">{capacityPerSlot}</strong>{" "}
            {capacityPerSlot === 1 ? "cita" : "citas"} por bloque (
            {technicians.length === 0 ? (
              <>
                1 cuadrilla base ·{" "}
                <Link href="/admin/tecnicos" className="text-red-400 hover:underline">
                  agrega técnicos
                </Link>
              </>
            ) : (
              `${technicians.length} ${technicians.length === 1 ? "técnico activo" : "técnicos activos"}`
            )}
            ).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#27272a] bg-[#121215] p-0.5">
            <Link
              href={`/admin/agenda?vista=semana&fecha=${anchorDate}`}
              className={cn(
                "rounded-md px-3 py-1.5 text-[11px] font-bold transition",
                view === "semana"
                  ? "bg-[#dc2626] text-white"
                  : "text-zinc-400 hover:text-white"
              )}
            >
              Semana
            </Link>
            <Link
              href={`/admin/agenda?vista=mes&fecha=${anchorDate}`}
              className={cn(
                "rounded-md px-3 py-1.5 text-[11px] font-bold transition",
                view === "mes"
                  ? "bg-[#dc2626] text-white"
                  : "text-zinc-400 hover:text-white"
              )}
            >
              Mes
            </Link>
          </div>

          <div className="inline-flex items-center gap-1">
            <Link
              href={`/admin/agenda?vista=${view}&fecha=${prevDate}`}
              className="rounded-lg border border-[#27272a] bg-[#121215] p-2 text-zinc-300 transition hover:border-zinc-600 hover:text-white"
              aria-label="Anterior"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Link>
            <Link
              href={`/admin/agenda?vista=${view}&fecha=${todayIso}`}
              className="rounded-lg border border-[#27272a] bg-[#121215] px-3 py-1.5 text-[11px] font-bold text-zinc-200 transition hover:border-zinc-600 hover:text-white"
            >
              Hoy
            </Link>
            <Link
              href={`/admin/agenda?vista=${view}&fecha=${nextDate}`}
              className="rounded-lg border border-[#27272a] bg-[#121215] p-2 text-zinc-300 transition hover:border-zinc-600 hover:text-white"
              aria-label="Siguiente"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Week View */}
      {view === "semana" ? (
        <section className="space-y-4">
          <h2 className="text-xs font-extrabold uppercase tracking-widest text-zinc-400">
            {formatShortDayLabel(dates[0] ?? anchorDate).label} —{" "}
            {formatShortDayLabel(dates[dates.length - 1] ?? anchorDate).label}
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-7">
            {dates.map((date) => {
              const { label } = formatShortDayLabel(date);
              const sunday = isSundayIso(date);
              const isToday = date === todayIso;
              const dayOrders = byDate.get(date) ?? [];
              const manana = dayOrders.filter((o) => o.scheduledSlot === "manana");
              const tarde = dayOrders.filter((o) => o.scheduledSlot === "tarde");
              const unslotted = dayOrders.filter((o) => !o.scheduledSlot);

              const renderSlot = (
                title: string,
                list: AgendaOrderDto[],
                tone: string
              ) => (
                <div className="space-y-1.5 rounded-lg border border-zinc-800/90 bg-[#09090b] p-2">
                  <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider">
                    <span className={tone}>{title}</span>
                    {!sunday && (
                      <span
                        className={cn(
                          "rounded px-1.5 py-0.5 font-mono text-[9px]",
                          list.length >= capacityPerSlot
                            ? "bg-rose-950/80 text-rose-300"
                            : "bg-zinc-800 text-zinc-300"
                        )}
                      >
                        {list.length}/{capacityPerSlot}
                      </span>
                    )}
                  </div>
                  {list.length === 0 ? (
                    <p className="text-[10px] text-zinc-600">
                      {sunday ? "Cerrado" : "Libre"}
                    </p>
                  ) : (
                    <ul className="space-y-1.5">
                      {list.map((o) => (
                        <li
                          key={o.id}
                          className="rounded border border-zinc-800 bg-[#121215] p-2 text-[10px]"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <Link
                              href={`/admin/ordenes/${o.id}`}
                              className="font-mono font-bold text-white hover:text-red-400"
                            >
                              {o.folio}
                            </Link>
                            <OrderStatusBadge status={o.status} compact />
                          </div>
                          <p className="mt-0.5 truncate font-semibold text-zinc-300">
                            {o.customerName}
                          </p>
                          <p className="truncate text-[9px] text-zinc-500">
                            {o.serviceName}
                          </p>
                          <p className="mt-1 flex items-center gap-1 text-[9px] text-zinc-400">
                            <UserCheck className="h-2.5 w-2.5 text-zinc-500" />
                            {o.technicianName ?? (
                              <span className="text-amber-400">Sin asignar</span>
                            )}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );

              return (
                <div
                  key={date}
                  className={cn(
                    "flex flex-col gap-2 rounded-xl border p-3",
                    isToday
                      ? "border-[#dc2626] bg-[#161215]"
                      : sunday
                        ? "border-zinc-900 bg-[#0d0d10]/70 opacity-75"
                        : "border-[#27272a] bg-[#121215]"
                  )}
                >
                  <div className="flex items-center justify-between border-b border-zinc-800 pb-1.5">
                    <span className="text-xs font-black uppercase text-white">
                      {label}
                    </span>
                    {isToday && (
                      <span className="rounded bg-[#dc2626] px-1.5 py-0.5 text-[9px] font-black uppercase text-white">
                        Hoy
                      </span>
                    )}
                  </div>
                  {renderSlot("Mañana", manana, "text-amber-300")}
                  {renderSlot("Tarde", tarde, "text-indigo-300")}
                  {unslotted.length > 0 &&
                    renderSlot("Sin bloque", unslotted, "text-zinc-400")}
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        /* Month View */
        <section className="space-y-3">
          <h2 className="text-xs font-extrabold uppercase tracking-widest text-zinc-400">
            {formatMonthHeading(anchorDate)}
          </h2>
          <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-extrabold uppercase tracking-wider text-zinc-500">
            {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {dates.map((date) => {
              const inMonth = !activeYearMonth || date.startsWith(activeYearMonth);
              const isToday = date === todayIso;
              const sunday = isSundayIso(date);
              const dayOrders = byDate.get(date) ?? [];
              const dayNum = Number.parseInt(date.slice(8, 10), 10);

              return (
                <Link
                  key={date}
                  href={`/admin/agenda?vista=semana&fecha=${date}`}
                  className={cn(
                    "min-h-[88px] rounded-lg border p-2 transition hover:border-zinc-600",
                    isToday
                      ? "border-[#dc2626] bg-[#1a1215]"
                      : sunday
                        ? "border-zinc-900 bg-[#0c0c0f]"
                        : "border-[#27272a] bg-[#121215]",
                    !inMonth && "opacity-35"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-white">
                      {dayNum}
                    </span>
                    {dayOrders.length > 0 && (
                      <span className="rounded-full bg-red-950/80 px-1.5 text-[9px] font-black text-red-300">
                        {dayOrders.length}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 space-y-1">
                    {dayOrders.slice(0, 2).map((o) => (
                      <div
                        key={o.id}
                        className="truncate rounded bg-zinc-800/90 px-1 py-0.5 text-[9px] text-zinc-200"
                      >
                        {o.scheduledSlot === "manana"
                          ? "AM"
                          : o.scheduledSlot === "tarde"
                            ? "PM"
                            : "·"}{" "}
                        {o.customerName}
                      </div>
                    ))}
                    {dayOrders.length > 2 && (
                      <span className="block text-[9px] text-zinc-500">
                        +{dayOrders.length - 2} más
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Pending dispatch queue */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-[#27272a] pb-2">
          <h2 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-zinc-300">
            <Users className="h-3.5 w-3.5 text-[#dc2626]" />
            Por agendar o sin técnico asignado ({pendingDispatch.length})
          </h2>
          <Link
            href="/admin/tecnicos"
            className="text-[11px] font-bold text-red-400 hover:underline"
          >
            Gestionar técnicos →
          </Link>
        </div>

        {pendingDispatch.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#27272a] bg-[#121215] py-8 text-center text-xs text-zinc-500">
            Todas las órdenes activas tienen fecha, bloque y técnico asignado.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {pendingDispatch.map((order) => (
              <div
                key={order.id}
                className="rounded-xl border border-[#27272a] bg-[#121215] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/admin/ordenes/${order.id}`}
                      className="font-mono text-xs font-extrabold text-white hover:text-red-400"
                    >
                      {order.folio}
                    </Link>
                    <OrderStatusBadge status={order.status} compact />
                  </div>
                  <span className="text-[11px] font-semibold text-zinc-300">
                    {order.customerName}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-zinc-400">
                  {order.serviceName}
                  {order.unitQuantity > 1 ? ` (×${order.unitQuantity})` : ""}
                </p>
                <p className="mt-0.5 flex items-center gap-1 truncate text-[10px] text-zinc-500">
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span className="truncate">{order.address}</span>
                </p>
                <OrderDispatchForm order={order} technicians={technicians} compact />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
