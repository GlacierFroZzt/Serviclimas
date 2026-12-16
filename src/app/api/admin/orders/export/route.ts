import { and, desc, eq, gte, lte, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import {
  BRAND_TIMEZONE,
  ORDER_STATUSES,
  type OrderStatus,
} from "@/core/config/constants";
import { getDb } from "@/core/db";
import { logger } from "@/core/observability/logger";
import { formatDateTime, todayInLocalIso } from "@/core/utils/format";
import { buildCsvDocument } from "@/modules/admin/csv";
import { users } from "@/modules/auth/schema";
import { getCurrentAppUser } from "@/modules/auth/service";
import { orders } from "@/modules/orders/schema";
import { serviceTypes } from "@/modules/pricing/schema";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await getCurrentAppUser();
    if (!user) {
      return Response.json({ error: "No autenticado" }, { status: 401 });
    }
    if (user.role !== "admin") {
      return Response.json({ error: "Acceso denegado" }, { status: 403 });
    }

    const url = new URL(req.url);
    const desde = url.searchParams.get("desde")?.trim() ?? "";
    const hasta = url.searchParams.get("hasta")?.trim() ?? "";
    const estatus = url.searchParams.get("estatus")?.trim() ?? "all";

    const conditions = [];
    if (/^\d{4}-\d{2}-\d{2}$/.test(desde)) {
      conditions.push(
        gte(sql`(${orders.createdAt} AT TIME ZONE ${BRAND_TIMEZONE})::date`, desde)
      );
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(hasta)) {
      conditions.push(
        lte(sql`(${orders.createdAt} AT TIME ZONE ${BRAND_TIMEZONE})::date`, hasta)
      );
    }
    if (
      estatus !== "all" &&
      (ORDER_STATUSES as readonly string[]).includes(estatus)
    ) {
      conditions.push(eq(orders.status, estatus as OrderStatus));
    }

    const db = getDb();
    const techUsers = alias(users, "export_tech_users");
    const rows = await db
      .select({
        folio: orders.folio,
        createdAt: orders.createdAt,
        status: orders.status,
        paymentStatus: orders.paymentStatus,
        customerName: users.name,
        customerEmail: users.email,
        customerPhone: users.phone,
        customerRole: users.role,
        serviceName: serviceTypes.name,
        unitQuantity: orders.unitQuantity,
        technicianName: techUsers.name,
        scheduledDate: orders.scheduledDate,
        scheduledSlot: orders.scheduledSlot,
        address: orders.address,
        distanceKm: orders.distanceKm,
        productsSubtotalMxn: orders.productsSubtotalMxn,
        serviceSubtotalMxn: orders.serviceSubtotalMxn,
        extrasSubtotalMxn: orders.extrasSubtotalMxn,
        discountMxn: orders.discountMxn,
        totalMxn: orders.totalMxn,
        depositPaidMxn: orders.depositPaidMxn,
        couponCode: orders.couponCode,
        requiresInvoice: orders.requiresInvoice,
      })
      .from(orders)
      .innerJoin(users, eq(orders.customerId, users.id))
      .innerJoin(serviceTypes, eq(orders.serviceTypeId, serviceTypes.id))
      .leftJoin(techUsers, eq(orders.technicianId, techUsers.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(orders.createdAt))
      .limit(5000);

    const headers = [
      "Folio",
      "Fecha creacion",
      "Estatus",
      "Estatus pago",
      "Cliente",
      "Correo",
      "Telefono",
      "Tipo cuenta",
      "Servicio",
      "Equipos",
      "Tecnico",
      "Fecha programada",
      "Bloque",
      "Direccion",
      "Distancia km",
      "Subtotal equipos MXN",
      "Subtotal servicio MXN",
      "Subtotal extras MXN",
      "Descuento MXN",
      "Total MXN",
      "Pagado MXN",
      "Saldo pendiente MXN",
      "Cupon",
      "Requiere CFDI",
    ];

    const dataRows = rows.map((r) => {
      const total = Number.parseFloat(r.totalMxn) || 0;
      const paid = Number.parseFloat(r.depositPaidMxn) || 0;
      const balance = Math.max(0, total - paid).toFixed(2);
      return [
        r.folio,
        formatDateTime(r.createdAt),
        r.status,
        r.paymentStatus,
        r.customerName,
        r.customerEmail,
        r.customerPhone,
        r.customerRole,
        r.serviceName,
        r.unitQuantity,
        r.technicianName ?? "",
        r.scheduledDate ?? "",
        r.scheduledSlot ?? "",
        r.address,
        r.distanceKm ?? "",
        r.productsSubtotalMxn,
        r.serviceSubtotalMxn,
        r.extrasSubtotalMxn,
        r.discountMxn,
        r.totalMxn,
        r.depositPaidMxn,
        balance,
        r.couponCode ?? "",
        r.requiresInvoice ? "Si" : "No",
      ];
    });

    const csv = buildCsvDocument(headers, dataRows);
    const filename = `serviclimas-ordenes-${todayInLocalIso()}.csv`;

    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    logger.error("admin_orders_csv_export_failed", err);
    return Response.json(
      { error: "No se pudo exportar el archivo CSV." },
      { status: 500 }
    );
  }
}
