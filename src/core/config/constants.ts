export const BRAND_NAME = "SERVICLIMAS";
export const BRAND_CITY = "Santiago, Nuevo León";
export const BRAND_COVERAGE_AREAS =
  "Santiago, Allende, Montemorelos y el Área Metropolitana de Monterrey";
export const BRAND_TIMEZONE = "America/Monterrey";

export const BASE_CENTER = {
  lat: 25.4265,
  lng: -100.1518,
} as const;

export const USER_ROLES = ["particular", "empresa", "tecnico", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ORDER_STATUSES = [
  "pendiente",
  "cotizado",
  "agendado",
  "en_camino",
  "en_proceso",
  "completado",
  "cancelado",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ACTIVE_ORDER_STATUSES: readonly OrderStatus[] = [
  "pendiente",
  "cotizado",
  "agendado",
  "en_camino",
  "en_proceso",
];

export const CLIENT_CANCELLABLE_STATUSES: readonly OrderStatus[] = [
  "pendiente",
  "cotizado",
];

export const SCHEDULED_SLOTS = ["manana", "tarde"] as const;
export type ScheduledSlot = (typeof SCHEDULED_SLOTS)[number];

export const SCHEDULED_SLOT_LABELS: Record<ScheduledSlot, string> = {
  manana: "Mañana (9:00 – 13:00)",
  tarde: "Tarde (14:00 – 18:00)",
};

export const REVIEW_STATUSES = ["pending", "approved", "rejected"] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export const PAYMENT_STATUSES = [
  "unpaid",
  "deposit_paid",
  "paid",
  "refunded",
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; badgeClass: string }
> = {
  unpaid: {
    label: "Pendiente de pago",
    badgeClass: "bg-zinc-900 text-zinc-400 border-zinc-700",
  },
  deposit_paid: {
    label: "Anticipo confirmado",
    badgeClass: "bg-blue-950/70 text-blue-300 border-blue-800/80",
  },
  paid: {
    label: "Liquidado",
    badgeClass: "bg-emerald-950/70 text-emerald-300 border-emerald-800/80",
  },
  refunded: {
    label: "Reembolsado",
    badgeClass: "bg-purple-950/70 text-purple-300 border-purple-800/80",
  },
};

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; shortLabel: string; badgeClass: string; dotClass: string }
> = {
  pendiente: {
    label: "Pendiente de revisión",
    shortLabel: "Pendiente",
    badgeClass: "bg-zinc-900 text-zinc-300 border-zinc-700",
    dotClass: "bg-zinc-400",
  },
  cotizado: {
    label: "Costo autorizado",
    shortLabel: "Cotizado",
    badgeClass: "bg-blue-950/70 text-blue-300 border-blue-800/80",
    dotClass: "bg-blue-400",
  },
  agendado: {
    label: "Cita agendada",
    shortLabel: "Agendado",
    badgeClass: "bg-indigo-950/70 text-indigo-300 border-indigo-800/80",
    dotClass: "bg-indigo-400",
  },
  en_camino: {
    label: "Cuadrilla en camino",
    shortLabel: "En camino",
    badgeClass: "bg-amber-950/70 text-amber-300 border-amber-700/80",
    dotClass: "bg-amber-400 animate-pulse",
  },
  en_proceso: {
    label: "Trabajo en proceso",
    shortLabel: "En proceso",
    badgeClass: "bg-orange-950/70 text-orange-300 border-orange-700/80",
    dotClass: "bg-orange-400 animate-pulse",
  },
  completado: {
    label: "Servicio completado",
    shortLabel: "Completado",
    badgeClass: "bg-emerald-950/70 text-emerald-300 border-emerald-800/80",
    dotClass: "bg-emerald-400",
  },
  cancelado: {
    label: "Solicitud cancelada",
    shortLabel: "Cancelado",
    badgeClass: "bg-rose-950/70 text-rose-300 border-rose-800/80",
    dotClass: "bg-rose-500",
  },
};

export const ORDER_ALLOWED_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pendiente: ["pendiente", "cotizado", "agendado", "cancelado"],
  cotizado: ["cotizado", "agendado", "en_camino", "cancelado"],
  agendado: ["agendado", "en_camino", "en_proceso", "completado", "cancelado"],
  en_camino: ["en_camino", "en_proceso", "completado", "cancelado"],
  en_proceso: ["en_proceso", "completado", "cancelado"],
  completado: ["completado"],
  cancelado: ["cancelado"],
};

export const FAULT_SYMPTOMS = [
  "No enfría lo suficiente",
  "Tira agua por la unidad interior",
  "Hace ruido inusual o vibración",
  "No enciende / marca código de error",
  "Mal olor al encender",
  "Otro (especificar en notas)",
] as const;
