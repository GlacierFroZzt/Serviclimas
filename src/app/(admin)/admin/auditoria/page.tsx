import type { Metadata } from "next";
import Link from "next/link";
import { History } from "lucide-react";
import { requireAdmin } from "@/core/security/guards";
import { cn } from "@/core/utils/cn";
import { formatDateTime } from "@/core/utils/format";
import { AdminNav } from "@/modules/admin/components/admin-nav";
import {
  getAdminNavCounts,
  listAuditLogsForAdmin,
} from "@/modules/admin/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Auditoría | Admin",
};

const ENTITIES = [
  { key: "all", label: "Todo" },
  { key: "orders", label: "Órdenes" },
  { key: "payments", label: "Pagos" },
  { key: "products", label: "Catálogo" },
  { key: "pricing_rules", label: "Precios" },
  { key: "service_types", label: "Servicios" },
  { key: "coupons", label: "Cupones" },
  { key: "users", label: "Usuarios" },
  { key: "settings", label: "Config." },
  { key: "reviews", label: "Reseñas" },
];

export default async function AdminAuditoriaPage({
  searchParams,
}: {
  searchParams: Promise<{ entidad?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const entity = sp.entidad && ENTITIES.some((e) => e.key === sp.entidad)
    ? sp.entidad
    : "all";

  const [logs, navCounts] = await Promise.all([
    listAuditLogsForAdmin({ entity, limit: 100 }),
    getAdminNavCounts(),
  ]);

  return (
    <div className="min-h-screen bg-[#09090b]">
      <AdminNav active="audit" {...navCounts} />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
        <div>
          <h1 className="flex items-center gap-2 text-lg font-black uppercase tracking-tight text-white">
            <History className="h-5 w-5 text-[#dc2626]" />
            Bitácora de auditoría
          </h1>
          <p className="text-xs text-zinc-500">
            Últimos 100 movimientos administrativos y operativos (precios,
            estatus, pagos, roles y configuración).
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-[#27272a] pb-3">
          {ENTITIES.map((e) => (
            <Link
              key={e.key}
              href={`/admin/auditoria?entidad=${e.key}`}
              className={cn(
                "rounded-lg border px-2.5 py-1 text-[11px] font-bold transition",
                entity === e.key
                  ? "border-[#dc2626] bg-[#dc2626] text-white"
                  : "border-zinc-800 bg-[#121215] text-zinc-400 hover:text-white"
              )}
            >
              {e.label}
            </Link>
          ))}
        </div>

        {logs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#27272a] bg-[#121215] py-12 text-center text-xs text-zinc-500">
            No hay registros de auditoría para este filtro.
          </div>
        ) : (
          <div className="space-y-2">
            {logs.map((log) => (
              <div
                key={log.id}
                className="rounded-xl border border-[#27272a] bg-[#121215] p-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-red-950/70 px-2 py-0.5 font-mono text-[10px] font-bold text-red-300">
                      {log.action}
                    </span>
                    <span className="rounded bg-zinc-800 px-2 py-0.5 font-mono text-[10px] text-zinc-300">
                      {log.entity}#{log.entityId.slice(0, 12)}
                    </span>
                    <span className="text-[11px] text-zinc-400">
                      por{" "}
                      <strong className="text-white">
                        {log.actorName ?? log.actorEmail ?? "Sistema"}
                      </strong>
                    </span>
                  </div>
                  <span className="text-[10px] text-zinc-500">
                    {formatDateTime(log.createdAt)}
                  </span>
                </div>
                {log.diff && Object.keys(log.diff).length > 0 && (
                  <pre className="mt-2 overflow-x-auto rounded-lg border border-zinc-800/80 bg-[#09090b] p-2.5 font-mono text-[10px] text-zinc-400">
                    {JSON.stringify(log.diff, null, 2)}
                  </pre>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
