import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CheckSquare,
  MapPin,
  SlidersHorizontal,
} from "lucide-react";
import { requireAdmin } from "@/core/security/guards";
import { OrderStatusBadge } from "@/core/ui/status-badge";
import { formatDateOnly, formatMxn } from "@/core/utils/format";
import { AdminNav } from "@/modules/admin/components/admin-nav";
import { getAdminDashboardData } from "@/modules/admin/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Consola de Administración",
};

export default async function AdminDashboardPage() {
  await requireAdmin();
  const { metrics, activeOrders } = await getAdminDashboardData();

  return (
    <div className="min-h-screen bg-[#09090b]">
      <AdminNav
        active="dashboard"
        pendingReviews={metrics.pendingReviews}
        pendingPayments={metrics.pendingPayments}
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
