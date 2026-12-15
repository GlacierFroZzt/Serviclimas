import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import {
  ORDER_STATUS_META,
  SCHEDULED_SLOT_LABELS,
} from "@/core/config/constants";
import {
  formatDateOnly,
  formatDateTime,
  formatMxn,
  toMoneyNumber,
} from "@/core/utils/format";
import type { OrderDetailDto } from "@/modules/orders/service";
import type { BusinessSettings } from "@/modules/settings/defaults";

function safeWinAnsi(text: string): string {
  // Helvetica estándar usa WinAnsiEncoding: reemplaza símbolos fuera de Latin-1 (ej. emojis o ×/–/•).
  return text
    .replace(/[–—]/g, "-")
    .replace(/[•·]/g, "-")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/×/g, "x")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "");
}

function wrapText(text: string, maxChars: number): string[] {
  const clean = safeWinAnsi(text).trim();
  if (!clean) return [];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    if (!current) {
      current = w;
    } else if (current.length + 1 + w.length <= maxChars) {
      current += ` ${w}`;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function generateOrderPdf(
  detail: OrderDetailDto,
  business: BusinessSettings
): Promise<Uint8Array> {
  const { order, serviceName, customer, items } = detail;
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([612, 792]); // Carta (US Letter)
  const { width, height } = page.getSize();

  const fontRegular = await pdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const dark = rgb(0.06, 0.06, 0.08);
  const red = rgb(0.86, 0.15, 0.15);
  const muted = rgb(0.4, 0.4, 0.44);
  const lineGray = rgb(0.85, 0.85, 0.88);
  const softBg = rgb(0.96, 0.96, 0.97);
  const white = rgb(1, 1, 1);

  const margin = 44;
  const contentW = width - margin * 2;

  // Header banner
  page.drawRectangle({ x: 0, y: height - 96, width, height: 96, color: dark });
  page.drawRectangle({ x: 0, y: height - 100, width, height: 4, color: red });

  page.drawText(safeWinAnsi(business.businessName.toUpperCase()), {
    x: margin,
    y: height - 46,
    size: 22,
    font: fontBold,
    color: white,
  });
  page.drawText(safeWinAnsi(`${business.city} - ${business.businessHours}`), {
    x: margin,
    y: height - 66,
    size: 9,
    font: fontRegular,
    color: rgb(0.75, 0.75, 0.78),
  });
  page.drawText(
    safeWinAnsi(`Tel/WhatsApp: ${business.whatsappPhone}  |  ${business.contactEmail}`),
    {
      x: margin,
      y: height - 80,
      size: 8.5,
      font: fontRegular,
      color: rgb(0.75, 0.75, 0.78),
    }
  );

  // Folio block on right
  const folioLabel = "COTIZACION / FICHA OFICIAL";
  page.drawText(folioLabel, {
    x: width - margin - fontBold.widthOfTextAtSize(folioLabel, 8),
    y: height - 38,
    size: 8,
    font: fontBold,
    color: red,
  });
  const folioText = safeWinAnsi(order.folio);
  page.drawText(folioText, {
    x: width - margin - fontBold.widthOfTextAtSize(folioText, 18),
    y: height - 58,
    size: 18,
    font: fontBold,
    color: white,
  });
  const dateText = safeWinAnsi(`Emitida: ${formatDateTime(order.createdAt)}`);
  page.drawText(dateText, {
    x: width - margin - fontRegular.widthOfTextAtSize(dateText, 8.5),
    y: height - 74,
    size: 8.5,
    font: fontRegular,
    color: rgb(0.75, 0.75, 0.78),
  });

  let y = height - 128;

  // Customer & order metadata box
  page.drawRectangle({
    x: margin,
    y: y - 82,
    width: contentW,
    height: 88,
    color: softBg,
    borderColor: lineGray,
    borderWidth: 1,
  });

  const colMid = margin + contentW * 0.54;
  page.drawText("DATOS DEL CLIENTE", {
    x: margin + 12,
    y: y - 10,
    size: 7.5,
    font: fontBold,
    color: muted,
  });
  page.drawText(safeWinAnsi(customer.name), {
    x: margin + 12,
    y: y - 24,
    size: 10.5,
    font: fontBold,
    color: dark,
  });
  page.drawText(
    safeWinAnsi(
      `${customer.role.toUpperCase()}${customer.companyName ? ` - ${customer.companyName}` : ""}`
    ),
    { x: margin + 12, y: y - 37, size: 8, font: fontRegular, color: muted }
  );
  const addrLines = wrapText(order.address, 48).slice(0, 2);
  addrLines.forEach((ln, idx) => {
    page.drawText(ln, {
      x: margin + 12,
      y: y - 51 - idx * 11,
      size: 8.5,
      font: fontRegular,
      color: dark,
    });
  });

  page.drawText("RESUMEN DEL SERVICIO", {
    x: colMid,
    y: y - 10,
    size: 7.5,
    font: fontBold,
    color: muted,
  });
  page.drawText(
    safeWinAnsi(`Servicio: ${serviceName} (x${order.unitQuantity})`),
    { x: colMid, y: y - 24, size: 8.5, font: fontBold, color: dark }
  );
  page.drawText(
    safeWinAnsi(`Estatus: ${ORDER_STATUS_META[order.status].label}`),
    { x: colMid, y: y - 37, size: 8.5, font: fontRegular, color: dark }
  );
  const schedLabel = order.scheduledDate
    ? `${formatDateOnly(order.scheduledDate)}${
        order.scheduledSlot ? ` (${SCHEDULED_SLOT_LABELS[order.scheduledSlot]})` : ""
      }`
    : "Por definir";
  page.drawText(safeWinAnsi(`Cita: ${schedLabel}`), {
    x: colMid,
    y: y - 50,
    size: 8.5,
    font: fontRegular,
    color: dark,
  });
  const validUntil = new Date(order.createdAt.getTime() + 7 * 24 * 60 * 60 * 1000);
  page.drawText(
    safeWinAnsi(`Vigencia estimada: ${formatDateOnly(validUntil.toISOString().slice(0, 10))}`),
    { x: colMid, y: y - 63, size: 8, font: fontRegular, color: muted }
  );

  y -= 106;

  // Technical specs
  page.drawText("ESPECIFICACIONES TECNICAS DEL SITIO", {
    x: margin,
    y,
    size: 8.5,
    font: fontBold,
    color: dark,
  });
  y -= 6;
  page.drawLine({
    start: { x: margin, y },
    end: { x: width - margin, y },
    thickness: 0.75,
    color: lineGray,
  });
  y -= 14;

  const specEntries = [
    `Piso: ${order.siteSpecs.floorLabel}`,
    `Preparacion electrica: ${order.siteSpecs.electricalLabel}`,
    `Montaje del motor: ${order.siteSpecs.mountLabel}`,
  ];
  if (order.siteSpecs.faultSymptom) {
    specEntries.push(`Sintoma reportado: ${order.siteSpecs.faultSymptom}`);
  }
  if (order.distanceKm) {
    specEntries.push(`Distancia estimada desde base: ${order.distanceKm} km`);
  }
  if (order.siteSpecs.additionalNotes) {
    specEntries.push(`Notas: ${order.siteSpecs.additionalNotes}`);
  }

  for (const entry of specEntries) {
    for (const ln of wrapText(entry, 95)) {
      page.drawText(ln, {
        x: margin,
        y,
        size: 8.5,
        font: fontRegular,
        color: dark,
      });
      y -= 12;
    }
  }

  y -= 12;

  // Items table header
  page.drawRectangle({
    x: margin,
    y: y - 18,
    width: contentW,
    height: 22,
    color: dark,
  });
  page.drawText("CONCEPTO", {
    x: margin + 10,
    y: y - 11,
    size: 8,
    font: fontBold,
    color: white,
  });
  page.drawText("CANT.", {
    x: width - margin - 185,
    y: y - 11,
    size: 8,
    font: fontBold,
    color: white,
  });
  page.drawText("P. UNITARIO", {
    x: width - margin - 135,
    y: y - 11,
    size: 8,
    font: fontBold,
    color: white,
  });
  page.drawText("IMPORTE", {
    x: width - margin - 62,
    y: y - 11,
    size: 8,
    font: fontBold,
    color: white,
  });

  y -= 32;

  for (const item of items) {
    if (y < 150) break;
    const unit = toMoneyNumber(item.unitPriceMxn);
    const lineTotal = unit * item.quantity;
    const nameLines = wrapText(item.name, 52).slice(0, 2);

    page.drawText(nameLines[0] ?? "", {
      x: margin + 10,
      y,
      size: 8.5,
      font: fontRegular,
      color: dark,
    });
    if (nameLines[1]) {
      page.drawText(nameLines[1], {
        x: margin + 10,
        y: y - 10,
        size: 8,
        font: fontRegular,
        color: muted,
      });
    }

    page.drawText(String(item.quantity), {
      x: width - margin - 178,
      y,
      size: 8.5,
      font: fontRegular,
      color: dark,
    });
    const unitStr = safeWinAnsi(formatMxn(unit));
    page.drawText(unitStr, {
      x: width - margin - 80 - fontRegular.widthOfTextAtSize(unitStr, 8.5),
      y,
      size: 8.5,
      font: fontRegular,
      color: dark,
    });
    const totalStr = safeWinAnsi(formatMxn(lineTotal));
    page.drawText(totalStr, {
      x: width - margin - 8 - fontBold.widthOfTextAtSize(totalStr, 8.5),
      y,
      size: 8.5,
      font: fontBold,
      color: dark,
    });

    const step = nameLines.length > 1 ? 24 : 18;
    page.drawLine({
      start: { x: margin, y: y - (step - 10) },
      end: { x: width - margin, y: y - (step - 10) },
      thickness: 0.4,
      color: lineGray,
    });
    y -= step;
  }

  y -= 10;

  // Totals block
  const totalsX = width - margin - 210;
  const rows: Array<{ label: string; value: string; bold?: boolean; accent?: boolean }> = [
    { label: "Subtotal equipos", value: formatMxn(order.productsSubtotalMxn) },
    { label: "Servicio base", value: formatMxn(order.serviceSubtotalMxn) },
    { label: "Extras y traslado", value: formatMxn(order.extrasSubtotalMxn) },
  ];
  if (toMoneyNumber(order.discountMxn) > 0) {
    rows.push({
      label: order.couponCode ? `Descuentos (${order.couponCode})` : "Descuentos",
      value: `-${formatMxn(order.discountMxn)}`,
    });
  }
  rows.push({
    label: "TOTAL MXN",
    value: `${formatMxn(order.totalMxn)} MXN`,
    bold: true,
    accent: true,
  });

  for (const r of rows) {
    if (r.accent) {
      y -= 4;
      page.drawRectangle({
        x: totalsX - 8,
        y: y - 7,
        width: 218,
        height: 22,
        color: dark,
      });
    }
    const f = r.bold ? fontBold : fontRegular;
    const sz = r.accent ? 10 : 8.5;
    const c = r.accent ? white : dark;
    const val = safeWinAnsi(r.value);
    page.drawText(safeWinAnsi(r.label), { x: totalsX, y, size: sz, font: f, color: c });
    page.drawText(val, {
      x: width - margin - 4 - f.widthOfTextAtSize(val, sz),
      y,
      size: sz,
      font: f,
      color: r.accent ? rgb(0.99, 0.65, 0.65) : c,
    });
    y -= r.accent ? 26 : 15;
  }

  // Footer disclaimer
  page.drawLine({
    start: { x: margin, y: 62 },
    end: { x: width - margin, y: 62 },
    thickness: 0.6,
    color: lineGray,
  });
  page.drawText(
    "Documento informativo. Los montos pueden ajustarse si en obra se requieren materiales adicionales previa autorizacion.",
    { x: margin, y: 48, size: 7.5, font: fontRegular, color: muted }
  );
  page.drawText(
    safeWinAnsi(`${business.businessName} - ${business.baseAddress}`),
    { x: margin, y: 36, size: 7.5, font: fontBold, color: muted }
  );

  return pdf.save();
}
