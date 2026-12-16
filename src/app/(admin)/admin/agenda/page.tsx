import type { Metadata } from "next";
import { requireAdmin } from "@/core/security/guards";
import { addDaysIso, addMonthsIso, todayInLocalIso } from "@/core/utils/format";
import { AdminNav } from "@/modules/admin/components/admin-nav";
import { getAdminNavCounts } from "@/modules/admin/service";
import {
  getMonthGridDatesIso,
  getWeekDatesIso,
} from "@/modules/scheduling/availability";
import { AgendaBoard } from "@/modules/scheduling/components/agenda-board";
import { getAgendaData } from "@/modules/scheduling/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Agenda | Admin",
};

export default async function AdminAgendaPage({
  searchParams,
}: {
  searchParams: Promise<{ vista?: string; fecha?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const view: "semana" | "mes" = sp.vista === "mes" ? "mes" : "semana";
  const todayIso = todayInLocalIso();
  const anchorDate =
    sp.fecha && /^\d{4}-\d{2}-\d{2}$/.test(sp.fecha) ? sp.fecha : todayIso;

  let dates: string[];
  let startDate: string;
  let endDate: string;
  let prevDate: string;
  let nextDate: string;
  let activeYearMonth: string | undefined;

  if (view === "mes") {
    const grid = getMonthGridDatesIso(anchorDate);
    dates = grid.dates;
    startDate = grid.startDate;
    endDate = grid.endDate;
    activeYearMonth = grid.yearMonth;
    prevDate = addMonthsIso(`${grid.yearMonth}-01`, -1);
    nextDate = addMonthsIso(`${grid.yearMonth}-01`, 1);
  } else {
    dates = getWeekDatesIso(anchorDate);
    startDate = dates[0] ?? anchorDate;
    endDate = dates[dates.length - 1] ?? anchorDate;
    prevDate = addDaysIso(startDate, -7);
    nextDate = addDaysIso(startDate, 7);
  }

  const [agenda, navCounts] = await Promise.all([
    getAgendaData({ startDate, endDate }),
    getAdminNavCounts(),
  ]);

  return (
    <div className="min-h-screen bg-[#09090b]">
      <AdminNav active="agenda" {...navCounts} />
      <main className="mx-auto max-w-7xl px-4 py-8">
        <AgendaBoard
          view={view}
          anchorDate={anchorDate}
          todayIso={todayIso}
          prevDate={prevDate}
          nextDate={nextDate}
          dates={dates}
          activeYearMonth={activeYearMonth}
          capacityPerSlot={agenda.capacityPerSlot}
          technicians={agenda.technicians}
          scheduledOrders={agenda.scheduledOrders}
          pendingDispatch={agenda.pendingDispatch}
        />
      </main>
    </div>
  );
}
