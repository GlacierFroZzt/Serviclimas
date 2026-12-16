import type { Metadata } from "next";
import Link from "next/link";
import {
  BellRing,
  Check,
  Clock,
  MessageCircle,
  RefreshCw,
  X,
} from "lucide-react";
import {
  REMINDER_KIND_META,
  type ReminderStatus,
} from "@/core/config/constants";
import { requireAdmin } from "@/core/security/guards";
import { cn } from "@/core/utils/cn";
import {
  formatDateOnly,
  formatDateTime,
  sanitizePhoneDigits,
} from "@/core/utils/format";
import { AdminNav } from "@/modules/admin/components/admin-nav";
import { getAdminNavCounts } from "@/modules/admin/service";
import {
  runRemindersNowAction,
  updateReminderStatusAction,
} from "@/modules/maintenance/actions";
import {
  getRecentScheduleRuns,
  listRemindersForAdmin,
} from "@/modules/maintenance/service";
import { buildCustomerDirectWhatsAppUrl } from "@/modules/notifications/whatsapp";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Recordatorios | Admin",
};

const TABS: Array<{ key: ReminderStatus | "all"; label: string }> = [
  { key: "pending", label: "Pendientes" },
  { key: "sent", label: "Enviados" },
  { key: "dismissed", label: "Descartados" },
  { key: "all", label: "Todos" },
];

export default async function AdminRecordatoriosPage({
  searchParams,
}: {
  searchParams: Promise<{ estatus?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const raw = sp.estatus ?? "pending";
  const status: ReminderStatus | "all" = TABS.some((t) => t.key === raw)
    ? (raw as ReminderStatus | "all")
    : "pending";

  const [items, runs, navCounts] = await Promise.all([
    listRemindersForAdmin(status),
    getRecentScheduleRuns(5),
    getAdminNavCounts(),
  ]);

  return (
    <div className="min-h-screen bg-[#09090b]">
      <AdminNav active="reminders" {...navCounts} />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="flex items-center gap-2 text-lg font-black uppercase tracking-tight text-white">
              <BellRing className="h-5 w-5 text-[#dc2626]" />
              Cola de recordatorios
            </h1>
            <p className="mt-0.5 text-xs text-zinc-400">
              Se genera automáticamente todos los días a las 09:00 h (
              <code>America/Monterrey</code>) vía <strong>Vercel Schedules</strong>{" "}
              para citas de mañana, mantenimientos próximos (≤15 días) y reseñas
              verificadas. Envía cada aviso en un clic por WhatsApp.
            </p>
          </div>
          <form action={runRemindersNowAction}>
            <button
              type="submit"
              className="btn-rojo-premium rounded-lg px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Buscar avisos ahora</span>
            </button>
          </form>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-[#27272a] pb-3">
          {TABS.map((t) => (
            <Link
              key={t.key}
              href={`/admin/recordatorios?estatus=${t.key}`}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-xs font-bold transition",
                status === t.key
                  ? "border-[#dc2626] bg-[#dc2626] text-white"
                  : "border-zinc-800 bg-[#121215] text-zinc-400 hover:text-white"
              )}
            >
              {t.label}
            </Link>
          ))}
        </div>

        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#27272a] bg-[#121215] py-12 text-center text-xs text-zinc-500">
            No hay recordatorios en esta vista.
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((r) => {
              const meta = REMINDER_KIND_META[r.kind];
              const hasPhone = sanitizePhoneDigits(r.customerPhone).length >= 10;
              return (
                <article
                  key={r.id}
                  className="space-y-3 rounded-xl border border-[#27272a] bg-[#121215] p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="text-sm font-bold text-white">
                        {r.customerName}
                      </span>
                      {r.orderId && r.orderFolio && (
                        <Link
                          href={`/admin/ordenes/${r.orderId}`}
                          className="rounded bg-zinc-800 px-2 py-0.5 font-mono text-[10px] font-bold text-zinc-200 hover:text-red-400"
                        >
                          {r.orderFolio}
                        </Link>
                      )}
                      {r.unitLabel && (
                        <span className="text-[11px] text-zinc-400">
                          {r.unitLabel}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-zinc-500">
                      Fecha objetivo: {formatDateOnly(r.dueDate)}
                    </span>
                  </div>

                  <pre className="whitespace-pre-wrap rounded-lg border border-zinc-800 bg-[#09090b] p-3 font-sans text-xs leading-relaxed text-zinc-300">
                    {r.messagePreview}
                  </pre>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10px] text-zinc-500">
                      {r.customerPhone || r.customerEmail}
                      {r.sentAt ? ` · Enviado ${formatDateTime(r.sentAt)}` : ""}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {hasPhone && (
                        <a
                          href={buildCustomerDirectWhatsAppUrl(
                            r.customerPhone,
                            r.messagePreview
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#25d366] px-3 py-1.5 text-[11px] font-black text-zinc-950 transition hover:bg-[#20ba56]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          Enviar por WhatsApp
                        </a>
                      )}
                      {r.status !== "sent" && (
                        <form action={updateReminderStatusAction}>
                          <input type="hidden" name="reminderId" value={r.id} />
                          <input type="hidden" name="status" value="sent" />
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-600 cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Marcar enviado
                          </button>
                        </form>
                      )}
                      {r.status !== "dismissed" && (
                        <form action={updateReminderStatusAction}>
                          <input type="hidden" name="reminderId" value={r.id} />
                          <input type="hidden" name="status" value="dismissed" />
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-[11px] font-bold text-zinc-300 hover:text-white cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                            Descartar
                          </button>
                        </form>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Automated schedule execution history */}
        <section className="space-y-2 rounded-xl border border-[#27272a] bg-[#121215] p-5">
          <h2 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-zinc-400">
            <Clock className="h-3.5 w-3.5 text-[#dc2626]" />
            Últimas ejecuciones automáticas (Vercel Schedules)
          </h2>
          {runs.length === 0 ? (
            <p className="text-xs text-zinc-500">
              Aún no se registran corridas automáticas. La próxima se ejecutará
              a las 09:00 h (America/Monterrey) o vía{" "}
              <code>vercel schedules invoke daily-reminders</code>.
            </p>
          ) : (
            <ul className="divide-y divide-zinc-800/80 text-xs">
              {runs.map((run) => (
                <li
                  key={run.executionId}
                  className="flex flex-wrap items-center justify-between gap-2 py-2 text-zinc-300"
                >
                  <span>
                    <strong className="text-white">{run.scheduleName}</strong> ·{" "}
                    <span className="font-mono text-[10px] text-zinc-500">
                      {run.executionId.slice(0, 16)}
                    </span>
                  </span>
                  <span className="text-[11px] text-zinc-400">
                    {run.createdCount} nuevos · {formatDateTime(run.ranAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
