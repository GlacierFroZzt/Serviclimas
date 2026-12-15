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
