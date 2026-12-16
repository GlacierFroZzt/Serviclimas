import type { ScheduledSlot } from "@/core/config/constants";
import { addDaysIso } from "@/core/utils/format";

export interface SlotAvailability {
  booked: number;
  capacity: number;
  remaining: number;
  available: boolean;
}

export interface DayAvailability {
  date: string;
  label: string;
  weekdayShort: string;
  isSunday: boolean;
  manana: SlotAvailability;
  tarde: SlotAvailability;
}

const WEEKDAY_SHORT_ES = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MONTH_SHORT_ES = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];
const MONTH_LONG_ES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

function parseUtcNoon(isoDate: string): Date {
  const [y, m, d] = isoDate.split("-").map((n) => Number.parseInt(n, 10));
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
}

export function isSundayIso(isoDate: string): boolean {
  return parseUtcNoon(isoDate).getUTCDay() === 0;
}

export function formatShortDayLabel(isoDate: string): {
  weekdayShort: string;
  label: string;
} {
  const dt = parseUtcNoon(isoDate);
  const wd = WEEKDAY_SHORT_ES[dt.getUTCDay()] ?? "";
  const day = dt.getUTCDate();
  const month = MONTH_SHORT_ES[dt.getUTCMonth()] ?? "";
  return { weekdayShort: wd, label: `${wd} ${day} ${month}` };
}

export function formatMonthHeading(isoDate: string): string {
  const dt = parseUtcNoon(isoDate);
  return `${MONTH_LONG_ES[dt.getUTCMonth()] ?? ""} ${dt.getUTCFullYear()}`;
}

export function computeSlotCapacity(activeTechnicianCount: number): number {
  return Math.max(1, Math.floor(activeTechnicianCount));
}

export function getUpcomingDatesIso(
  startDateIso: string,
  count: number
): string[] {
  const out: string[] = [];
  for (let i = 0; i < count; i += 1) {
    out.push(addDaysIso(startDateIso, i));
  }
  return out;
}

export function getWeekDatesIso(anchorIso: string): string[] {
  const dt = parseUtcNoon(anchorIso);
  const dow = dt.getUTCDay(); // 0=Sun..6=Sat
  const offsetToMonday = dow === 0 ? -6 : 1 - dow;
  const monday = addDaysIso(anchorIso, offsetToMonday);
  return getUpcomingDatesIso(monday, 7);
}

export function getMonthGridDatesIso(anchorIso: string): {
  yearMonth: string;
  dates: string[];
  startDate: string;
  endDate: string;
} {
  const [y, m] = anchorIso.split("-").map((n) => Number.parseInt(n, 10));
  const firstOfMonth = `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-01`;
  const lastDayNum = new Date(Date.UTC(y, m, 0, 12, 0, 0)).getUTCDate();
  const lastOfMonth = `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(lastDayNum).padStart(2, "0")}`;

  const firstDow = parseUtcNoon(firstOfMonth).getUTCDay();
  const padBefore = firstDow === 0 ? 6 : firstDow - 1;
  const lastDow = parseUtcNoon(lastOfMonth).getUTCDay();
  const padAfter = lastDow === 0 ? 0 : 7 - lastDow;

  const startDate = addDaysIso(firstOfMonth, -padBefore);
  const totalDays = padBefore + lastDayNum + padAfter;
  const dates = getUpcomingDatesIso(startDate, totalDays);

  return {
    yearMonth: firstOfMonth.slice(0, 7),
    dates,
    startDate,
    endDate: dates[dates.length - 1] ?? lastOfMonth,
  };
}

export function computeSlotAvailability(params: {
  dates: string[];
  bookings: Array<{ date: string; slot: ScheduledSlot }>;
  capacityPerSlot: number;
}): DayAvailability[] {
  const counts = new Map<string, number>();
  for (const b of params.bookings) {
    const key = `${b.date}|${b.slot}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const cap = Math.max(1, params.capacityPerSlot);

  return params.dates.map((date) => {
    const sunday = isSundayIso(date);
    const { weekdayShort, label } = formatShortDayLabel(date);

    const buildSlot = (slot: ScheduledSlot): SlotAvailability => {
      if (sunday) {
        return { booked: 0, capacity: 0, remaining: 0, available: false };
      }
      const booked = counts.get(`${date}|${slot}`) ?? 0;
      const remaining = Math.max(0, cap - booked);
      return {
        booked,
        capacity: cap,
        remaining,
        available: remaining > 0,
      };
    };

    return {
      date,
      label,
      weekdayShort,
      isSunday: sunday,
      manana: buildSlot("manana"),
      tarde: buildSlot("tarde"),
    };
  });
}
