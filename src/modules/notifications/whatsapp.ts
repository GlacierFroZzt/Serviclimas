import {
  buildGoogleMapsUrl,
  formatMxn,
  sanitizePhoneDigits,
} from "@/core/utils/format";
import type { SiteSpecs } from "@/modules/orders/schema";

export function buildOrderWhatsAppUrl(params: {
  businessPhone: string;
  businessName: string;
  folio: string;
  customerName: string;
  accountType: string;
  address: string;
  lat: number | null;
  lng: number | null;
  serviceName: string;
  productName?: string | null;
  siteSpecs: SiteSpecs;
  totalMxn: number;
}): string {
  const digits = sanitizePhoneDigits(params.businessPhone);
  const lines: string[] = [
    `Hola ${params.businessName}, acabo de registrar una solicitud desde el sitio web.`,
    "",
    `*Folio:* ${params.folio}`,
    `*Cliente:* ${params.customerName} (${params.accountType.toUpperCase()})`,
    `*Servicio:* ${params.serviceName}`,
  ];

  if (params.productName) {
    lines.push(`*Equipo:* ${params.productName}`);
  }

  lines.push(`*Dirección:* ${params.address}`);

  if (params.lat !== null && params.lng !== null) {
    lines.push(`*Ubicación GPS:* ${buildGoogleMapsUrl(params.lat, params.lng)}`);
  }

  lines.push(
    "",
    "*Detalles técnicos:*",
    `• Piso: ${params.siteSpecs.floorLabel}`,
    `• Preparación eléctrica: ${params.siteSpecs.electricalLabel}`,
    `• Ubicación del condensador: ${params.siteSpecs.mountLabel}`
  );

  if (params.siteSpecs.additionalNotes.trim()) {
    lines.push(`• Notas: ${params.siteSpecs.additionalNotes.trim()}`);
  }

  lines.push(
    "",
    `*Total estimado:* ${formatMxn(params.totalMxn)} MXN`,
    "Quedo atento para confirmar fecha y horario."
  );

  return `https://api.whatsapp.com/send?phone=${encodeURIComponent(
    digits
  )}&text=${encodeURIComponent(lines.join("\n"))}`;
}

export function buildDirectWhatsAppUrl(phone: string, text?: string): string {
  const digits = sanitizePhoneDigits(phone);
  const query = text ? `&text=${encodeURIComponent(text)}` : "";
  return `https://api.whatsapp.com/send?phone=${encodeURIComponent(digits)}${query}`;
}

function normalizeMexicoPhone(raw: string): string {
  const digits = sanitizePhoneDigits(raw);
  return digits.length === 10 ? `52${digits}` : digits;
}

export function buildReceiptSentWhatsAppUrl(params: {
  businessPhone: string;
  businessName: string;
  folio: string;
  amountMxn: number;
  reference?: string;
}): string {
  const lines = [
    `Hola ${params.businessName}, acabo de subir mi comprobante de transferencia.`,
    `*Folio:* ${params.folio}`,
    `*Monto:* ${formatMxn(params.amountMxn)} MXN`,
  ];
  if (params.reference?.trim()) {
    lines.push(`*Referencia / Rastreo:* ${params.reference.trim()}`);
  }
  lines.push("Quedo atento a la confirmación.");
  return buildDirectWhatsAppUrl(params.businessPhone, lines.join("\n"));
}

export function buildAdminStatusWhatsAppUrl(params: {
  customerPhone: string;
  customerName: string;
  businessName: string;
  folio: string;
  statusLabel: string;
  totalMxn: number;
  remainingMxn?: number;
  scheduledLabel?: string | null;
  trackingUrl?: string;
}): string {
  const lines = [
    `Hola ${params.customerName}, te escribimos de *${params.businessName}*.`,
    `Tu orden *${params.folio}* cambió a: *${params.statusLabel}*.`,
  ];
  if (params.scheduledLabel) {
    lines.push(`*Cita programada:* ${params.scheduledLabel}`);
  }
  lines.push(`*Total:* ${formatMxn(params.totalMxn)} MXN`);
  if (params.remainingMxn !== undefined && params.remainingMxn > 0) {
    lines.push(`*Saldo pendiente:* ${formatMxn(params.remainingMxn)} MXN`);
  }
  if (params.trackingUrl) {
    lines.push(`Seguimiento: ${params.trackingUrl}`);
  }
  return buildDirectWhatsAppUrl(
    normalizeMexicoPhone(params.customerPhone),
    lines.join("\n")
  );
}

export function buildCustomerDirectWhatsAppUrl(
  customerPhone: string,
  text: string
): string {
  return buildDirectWhatsAppUrl(normalizeMexicoPhone(customerPhone), text);
}
