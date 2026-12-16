import type { Metadata } from "next";
import Link from "next/link";
import {
  Calendar,
  Download,
  MapPin,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import {
  ORDER_STATUSES,
  ORDER_STATUS_META,
  type OrderStatus,
} from "@/core/config/constants";
import { requireAdmin } from "@/core/security/guards";
import { OrderStatusBadge } from "@/core/ui/status-badge";
import { cn } from "@/core/utils/cn";
import {
  formatDateOnly,
  formatDateTime,
  formatMxn,
} from "@/core/utils/format";
import { AdminNav } from "@/modules/admin/components/admin-nav";
import {
  getAdminNavCounts,
  listOrdersForAdmin,
} from "@/modules/admin/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Órdenes | Admin",
};

const TABS: { key: OrderStatus | "activas" | "all"; label: string }[] = [
  { key: "activas", label: "Activas" },
  { key: "all", label: "Todas" },
  ...ORDER_STATUSES.map((s) => ({
    key: s,
    label: ORDER_STATUS_META[s].shortLabel,
  })),
];

export default async function AdminOrdenesPage({
  searchParams,
}: {
  searchParams: Promise<{ estatus?: string; q?: string; p?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const rawStatus = sp.estatus ?? "all";
  const validStatus = TABS.some((t) => t.key === rawStatus)
    ? (rawStatus as OrderStatus | "activas" | "all")
    : "all";
  const query = sp.q ?? "";
  const page = Math.max(1, Number.parseInt(sp.p ?? "1", 10) || 1);

  const [result, navCounts] = await Promise.all([
    listOrdersForAdmin({ status: validStatus, query, page, pageSize: 20 }),
    getAdminNavCounts(),
  ]);

  const buildUrl = (next: { estatus?: string; q?: string; p?: number }) => {
    const qs = new URLSearchParams();
    qs.set("estatus", next.estatus ?? validStatus);
    const qVal = next.q ?? query;
    if (qVal.trim()) qs.set("q", qVal.trim());
    if ((next.p ?? 1) > 1) qs.set("p", String(next.p));
    return `/admin/ordenes?${qs.toString()}`;
  };

  return (
    <div className="min-h-screen bg-[#09090b]">
      <AdminNav active="orders" {...navCounts} />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-lg font-black uppercase tracking-tight text-white">
              Historial de órdenes ({result.total})
            </h1>
            <p className="text-xs text-zinc-500">
              Consulta, filtra y busca cualquier folio, incluidas completadas y
              canceladas.
            </p>
          </div>

          <form action="/admin/ordenes" method="GET" className="flex gap-2">
            <input type="hidden" name="estatus" value={validStatus} />
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                type="search"
                name="q"
                defaultValue={query}
                placeholder="Folio, cliente, teléfono..."
                className="input-oscuro w-56 pl-9 text-xs sm:w-64"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-zinc-800 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-zinc-700 cursor-pointer"
            >
              Buscar
            </button>
          </form>
        </div>

        {/* CSV Export bar */}
        <form
          action="/api/admin/orders/export"
          method="GET"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#27272a] bg-[#121215] px-4 py-3 text-xs"
        >
          <span className="font-bold text-zinc-300">
            Exportar órdenes a CSV (Excel)
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {validStatus !== "all" && validStatus !== "activas" && (
              <input type="hidden" name="estatus" value={validStatus} />
            )}
            <label className="inline-flex items-center gap-1 text-[10px] text-zinc-400">
              Desde
              <input
                type="date"
                name="desde"
                className="input-oscuro h-7 px-2 text-[11px]"
              />
            </label>
            <label className="inline-flex items-center gap-1 text-[10px] text-zinc-400">
              Hasta
              <input
                type="date"
                name="hasta"
                className="input-oscuro h-7 px-2 text-[11px]"
              />
            </label>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-[11px] font-bold text-white transition hover:border-[#dc2626] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#dc2626]" />
              Descargar CSV
            </button>
          </div>
        </form>

        {/* Status tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-[#27272a] pb-3">
          {TABS.map((tab) => (
            <Link
              key={tab.key}
              href={buildUrl({ estatus: tab.key, p: 1 })}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-[11px] font-bold transition",
                validStatus === tab.key
                  ? "border-[#dc2626] bg-[#dc2626] text-white"
                  : "border-zinc-800 bg-[#121215] text-zinc-400 hover:text-white"
              )}
            >
              {tab.label}
            </Link>
          ))}
        </div>

        {result.items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#27272a] bg-[#121215] py-12 text-center text-xs text-zinc-500">
            No se encontraron órdenes con los criterios seleccionados.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {result.items.map((o) => (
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
                  <div className="flex flex-wrap gap-3 text-[10px] text-zinc-500">
                    <span>Creada: {formatDateTime(o.createdAt)}</span>
                    {o.scheduledDate && (
                      <span className="inline-flex items-center gap-1 font-semibold text-indigo-300">
                        <Calendar className="h-3 w-3" />
                        Cita: {formatDateOnly(o.scheduledDate)}
                      </span>
                    )}
                    {o.customerPhone && <span>Tel: {o.customerPhone}</span>}
                  </div>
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

        {result.totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 pt-2">
            {Array.from({ length: result.totalPages }).map((_, i) => {
              const p = i + 1;
              return (
                <Link
                  key={p}
                  href={buildUrl({ p })}
                  className={cn(
                    "rounded-lg border px-3 py-1.5 text-xs font-bold transition",
                    p === result.page
                      ? "border-[#dc2626] bg-[#dc2626] text-white"
                      : "border-zinc-800 bg-[#121215] text-zinc-400 hover:text-white"
                  )}
                >
                  {p}
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
