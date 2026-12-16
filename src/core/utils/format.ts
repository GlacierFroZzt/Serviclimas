import { BRAND_TIMEZONE } from "@/core/config/constants";

const mxnFormatter = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateTimeFormatter = new Intl.DateTimeFormat("es-MX", {
  timeZone: BRAND_TIMEZONE,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const dateFormatter = new Intl.DateTimeFormat("es-MX", {
  timeZone: BRAND_TIMEZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
});

export function formatMxn(amount: number | string | null | undefined): string {
  const value = typeof amount === "string" ? Number.parseFloat(amount) : amount;
  return mxnFormatter.format(Number.isFinite(value) ? Number(value) : 0);
}

export function toMoneyNumber(value: number | string | null | undefined): number {
  const parsed = typeof value === "string" ? Number.parseFloat(value) : value;
  if (!Number.isFinite(parsed)) return 0;
  return Math.round(Number(parsed) * 100) / 100;
}

export function toMoneyString(value: number): string {
  return toMoneyNumber(value).toFixed(2);
}

export function formatDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  return dateTimeFormatter.format(d);
}

export function formatDateOnly(isoDate: string | null | undefined): string {
  if (!isoDate) return "Por definir";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!match) return isoDate;
  const d = new Date(`${match[1]}-${match[2]}-${match[3]}T12:00:00Z`);
  return dateFormatter.format(d);
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "CL";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function formatRelativeDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const diffMs = Date.now() - d.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return "Hoy";
  if (diffDays === 1) return "Hace 1 día";
  if (diffDays < 7) return `Hace ${diffDays} días`;
  const weeks = Math.floor(diffDays / 7);
  if (weeks < 5) return weeks === 1 ? "Hace 1 semana" : `Hace ${weeks} semanas`;
  const months = Math.floor(diffDays / 30);
  if (months < 12) return months === 1 ? "Hace 1 mes" : `Hace ${months} meses`;
  const years = Math.floor(months / 12);
  return years === 1 ? "Hace 1 año" : `Hace ${years} años`;
}

export function sanitizePhoneDigits(phone: string): string {
  return phone.replace(/\D/g, "");
}

export function buildGoogleMapsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${lat.toFixed(6)},${lng.toFixed(6)}`
  )}`;
}

export function buildWazeUrl(lat: number, lng: number): string {
  return `https://waze.com/ul?ll=${encodeURIComponent(
    `${lat.toFixed(6)},${lng.toFixed(6)}`
  )}&navigate=yes`;
}

export function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map((n) => Number.parseInt(n, 10));
  const dt = new Date(Date.UTC(y, m - 1, d + days, 12, 0, 0));
  return dt.toISOString().slice(0, 10);
}

export function addMonthsIso(isoDate: string, months: number): string {
  const [y, m, d] = isoDate.split("-").map((n) => Number.parseInt(n, 10));
  const target = new Date(Date.UTC(y, m - 1 + months, 1, 12, 0, 0));
  const lastDay = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0, 12, 0, 0)
  ).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  return target.toISOString().slice(0, 10);
}

export function todayInLocalIso(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: BRAND_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}
