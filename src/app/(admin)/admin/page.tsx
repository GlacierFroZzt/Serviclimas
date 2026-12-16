import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Calendar,
  CheckSquare,
  MapPin,
  SlidersHorizontal,
  TrendingUp,
} from "lucide-react";
import { requireAdmin } from "@/core/security/guards";
import { OrderStatusBadge } from "@/core/ui/status-badge";
import { formatDateOnly, formatMxn } from "@/core/utils/format";
import { AdminNav } from "@/modules/admin/components/admin-nav";
import {
  getAdminAnalytics,
  getAdminDashboardData,
} from "@/modules/admin/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Consola de Administración",
};

export default async function AdminDashboardPage() {
  await requireAdmin();
  const [{ metrics, activeOrders }, analytics] = await Promise.all([
    getAdminDashboardData(),
    getAdminAnalytics(),
  ]);

  const maxMonthRevenue = Math.max(
    1,
    ...analytics.monthlySeries.map((m) => m.bookedRevenue)
  );
  const maxServiceCount = Math.max(
    1,
    ...analytics.serviceBreakdown.map((s) => s.orderCount)
  );

  return (
    <div className="min-h-screen bg-[#09090b]">
      <AdminNav
        active="dashboard"
        pendingReviews={metrics.pendingReviews}
        pendingPayments={metrics.pendingPayments}
        pendingReminders={metrics.pendingReminders}
      />

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8">
        {/* KPIs */}
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-6">
          <div className="rounded-xl border border-[#27272a] bg-[#121215] p-5">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Solicitudes hoy
            </span>
            <span className="mt-1 block text-2xl font-black text-white">
              {metrics.todayCount}
            </span>
          </div>

          <div className="rounded-xl border border-[#27272a] border-l-4 border-l-amber-500 bg-[#121215] p-5">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Pendientes
            </span>
            <span className="mt-1 block text-2xl font-black text-amber-400">
              {metrics.pendingCount}
            </span>
          </div>

          <div className="rounded-xl border border-[#27272a] border-l-4 border-l-blue-500 bg-[#121215] p-5">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              En operación
            </span>
            <span className="mt-1 block text-2xl font-black text-blue-400">
              {metrics.activeFieldCount}
            </span>
          </div>

          <div className="rounded-xl border border-[#27272a] border-l-4 border-l-emerald-500 bg-[#121215] p-5">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Completadas
            </span>
            <span className="mt-1 block text-2xl font-black text-emerald-400">
              {metrics.completedCount}
            </span>
          </div>

          <Link
            href="/admin/pagos"
            className="rounded-xl border border-[#27272a] border-l-4 border-l-cyan-500 bg-[#121215] p-5 transition hover:border-zinc-600"
          >
            <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Pagos por validar
            </span>
            <span className="mt-1 block text-2xl font-black text-cyan-400">
              {metrics.pendingPayments}
            </span>
          </Link>

          <Link
            href="/admin/resenas"
            className="rounded-xl border border-[#27272a] border-l-4 border-l-red-500 bg-[#121215] p-5 transition hover:border-zinc-600"
          >
            <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Reseñas por aprobar
            </span>
            <span className="mt-1 block text-2xl font-black text-red-400">
              {metrics.pendingReviews}
            </span>
          </Link>
        </section>

        {/* Analytics KPIs */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#27272a] bg-[#121215] p-5">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Cobrado este mes
            </span>
            <span className="mt-1 block font-mono text-xl font-black text-emerald-400">
              {formatMxn(analytics.currentMonthCollectedMxn)}
            </span>
            <span className="mt-0.5 block text-[10px] text-zinc-500">
              Cotizado mes: {formatMxn(analytics.currentMonthBookedMxn)}
            </span>
          </div>
          <div className="rounded-xl border border-[#27272a] bg-[#121215] p-5">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Ticket promedio
            </span>
            <span className="mt-1 block font-mono text-xl font-black text-white">
              {formatMxn(analytics.avgTicketMxn)}
            </span>
            <span className="mt-0.5 block text-[10px] text-zinc-500">
              Sobre órdenes completadas
            </span>
          </div>
          <div className="rounded-xl border border-[#27272a] bg-[#121215] p-5">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Tasa de conversión
            </span>
            <span className="mt-1 block font-mono text-xl font-black text-white">
              {analytics.conversionRatePct.toFixed(1)}%
            </span>
            <span className="mt-0.5 block text-[10px] text-zinc-500">
              {metrics.completedCount} de {metrics.totalOrders} totales
            </span>
          </div>
          <Link
            href="/admin/recordatorios"
            className="rounded-xl border border-[#27272a] border-l-4 border-l-indigo-500 bg-[#121215] p-5 transition hover:border-zinc-600"
          >
            <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Avisos pendientes
            </span>
            <span className="mt-1 block text-xl font-black text-indigo-300">
              {metrics.pendingReminders}
            </span>
            <span className="mt-0.5 block text-[10px] text-zinc-500">
              Citas, mantto. y reseñas →
            </span>
          </Link>
        </section>

        {/* Charts: monthly revenue & services breakdown */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-4 rounded-xl border border-[#27272a] bg-[#121215] p-5 lg:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-zinc-300">
                <TrendingUp className="h-3.5 w-3.5 text-[#dc2626]" />
                Ingresos por mes (últimos 6 meses)
              </h2>
              <span className="text-[10px] text-zinc-500">
                Rojo: cotizado · Verde: cobrado
              </span>
            </div>
            <div className="grid h-44 grid-cols-6 items-end gap-3 pt-4">
              {analytics.monthlySeries.map((m) => {
                const bookedPct = Math.max(
                  m.bookedRevenue > 0 ? 6 : 0,
                  Math.round((m.bookedRevenue / maxMonthRevenue) * 100)
                );
                const collectedPct = Math.max(
                  m.collectedRevenue > 0 ? 6 : 0,
                  Math.round((m.collectedRevenue / maxMonthRevenue) * 100)
                );
                return (
                  <div
                    key={m.key}
                    className="flex h-full flex-col items-center justify-end gap-1.5"
                    title={`${m.label}: Cotizado ${formatMxn(m.bookedRevenue)} · Cobrado ${formatMxn(m.collectedRevenue)} (${m.orderCount} órdenes)`}
                  >
                    <div className="flex h-32 w-full items-end justify-center gap-1">
                      <div
                        className="w-3 rounded-t bg-[#dc2626]/80 transition-all"
                        style={{ height: `${bookedPct}%` }}
                      />
                      <div
                        className="w-3 rounded-t bg-emerald-500/80 transition-all"
                        style={{ height: `${collectedPct}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-zinc-400">
                      {m.label}
                    </span>
                    <span className="font-mono text-[9px] text-zinc-500">
                      {m.orderCount} órd.
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-4 rounded-xl border border-[#27272a] bg-[#121215] p-5 lg:col-span-5">
            <h2 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-zinc-300">
              <BarChart3 className="h-3.5 w-3.5 text-[#dc2626]" />
              Servicios más solicitados
            </h2>
            {analytics.serviceBreakdown.length === 0 ? (
              <p className="py-10 text-center text-xs text-zinc-500">
                Aún no hay órdenes para graficar.
              </p>
            ) : (
              <ul className="space-y-3">
                {analytics.serviceBreakdown.map((s) => {
                  const pct = Math.max(
                    8,
                    Math.round((s.orderCount / maxServiceCount) * 100)
                  );
                  return (
                    <li key={s.serviceName} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="truncate font-semibold text-zinc-200">
                          {s.serviceName}
                        </span>
                        <span className="shrink-0 font-mono text-[10px] text-zinc-400">
                          {s.orderCount} · {formatMxn(s.revenue)}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-800">
                        <div
                          className="h-full rounded-full bg-[#dc2626]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        {/* Active queue */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#27272a] pb-2">
            <h1 className="text-xs font-extrabold uppercase tracking-widest text-zinc-300">
              Cola de atención activa
            </h1>
            <Link
              href="/admin/ordenes?estatus=all"
              className="inline-flex items-center gap-1 text-xs font-bold text-red-400 hover:underline"
            >
              <span>Ver historial completo</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {activeOrders.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#27272a] bg-[#121215] py-12 text-center text-xs text-zinc-500">
              <CheckSquare className="mx-auto mb-2 h-6 w-6 text-zinc-600" />
              No hay solicitudes activas pendientes en este momento.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {activeOrders.map((o) => (
                <div
                  key={o.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-[#27272a] bg-[#121215] p-5 transition hover:border-zinc-700 md:flex-row md:items-center"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-zinc-800 px-2 py-0.5 font-mono text-xs font-bold text-white">
                        {o.folio} — {o.customerName}
                      </span>
                      <OrderStatusBadge status={o.status} compact />
                      <span className="text-[11px] text-zinc-500">
                        {o.serviceName}
                      </span>
                    </div>
                    <p className="flex items-center gap-1.5 truncate text-xs text-zinc-400">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-600" />
                      <span className="truncate">{o.address}</span>
                    </p>
                    {o.scheduledDate && (
                      <p className="inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-300">
                        <Calendar className="h-3 w-3" />
                        Programado: {formatDateOnly(o.scheduledDate)}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-5 border-t border-[#27272a] pt-3 md:justify-end md:border-t-0 md:pt-0">
                    <div className="text-left md:text-right">
                      <span className="block text-[9px] uppercase text-zinc-500">
                        Total
                      </span>
                      <span className="text-sm font-black text-white">
                        {formatMxn(o.totalMxn)}
                      </span>
                    </div>
                    <Link
                      href={`/admin/ordenes/${o.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-800 px-3.5 py-2 text-[11px] font-bold text-white transition hover:bg-[#dc2626]"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      Gestionar
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
