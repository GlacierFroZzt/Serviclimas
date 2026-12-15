/**
 * Script de migración única desde la base MySQL heredada (Clever Cloud) hacia Neon Postgres.
 *
 * Requisitos:
 *  1. Rota primero la contraseña expuesta en Clever Cloud.
 *  2. Define LEGACY_MYSQL_URL únicamente en tu entorno local (nunca la subas a Git).
 *  3. Instala mysql2 temporalmente (`pnpm add -D mysql2`) y ejecuta:
 *       pnpm db:seed
 *       pnpm db:migrate-mysql
 */
import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import type { OrderStatus, UserRole } from "../src/core/config/constants";
import { closeDb, getDb } from "../src/core/db";
import { users } from "../src/modules/auth/schema";
import { orders, orderStatusHistory } from "../src/modules/orders/schema";
import { serviceTypes } from "../src/modules/pricing/schema";
import { reviews } from "../src/modules/reviews/schema";

function mapLegacyStatus(raw: string): OrderStatus {
  const normalized = raw.trim().toLowerCase();
  if (normalized === "cotizado") return "cotizado";
  if (normalized === "en camino") return "en_camino";
  if (normalized === "completado") return "completado";
  if (normalized === "cancelado") return "cancelado";
  return "pendiente";
}

function mapLegacyRole(raw: string | null | undefined): UserRole {
  if (raw === "admin") return "admin";
  if (raw === "empresa") return "empresa";
  return "particular";
}

async function run() {
  const mysqlUrl = process.env.LEGACY_MYSQL_URL;
  if (!mysqlUrl) {
    console.error(
      "Define la variable de entorno LEGACY_MYSQL_URL antes de ejecutar este script."
    );
    process.exitCode = 1;
    return;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let mysql: any;
  try {
    const modName = "mysql2/promise";
    mysql = await import(modName);
  } catch {
    console.error(
      "Instala mysql2 temporalmente para migrar: pnpm add -D mysql2"
    );
    process.exitCode = 1;
    return;
  }

  const conn = await mysql.createConnection(mysqlUrl);
  const db = getDb();

  try {
    const [defaultService] = await db
      .select()
      .from(serviceTypes)
      .where(eq(serviceTypes.slug, "instalacion-basica"))
      .limit(1);

    if (!defaultService) {
      throw new Error("Ejecuta primero `pnpm db:seed`.");
    }

    const [legacyUsers] = await conn.query("SELECT * FROM clientes");
    const userIdMap = new Map<number, string>();

    for (const row of legacyUsers) {
      const email = String(row.correo ?? "").trim().toLowerCase();
      if (!email) continue;
      const [inserted] = await db
        .insert(users)
        .values({
          externalAuthId: `legacy:${row.id}`,
          name: String(row.nombre ?? "Cliente").trim(),
          email,
          phone: String(row.telefono ?? "").replace(/\D/g, ""),
          role: mapLegacyRole(row.tipo_usuario),
        })
        .onConflictDoNothing({ target: users.email })
        .returning({ id: users.id });

      if (inserted) {
        userIdMap.set(Number(row.id), inserted.id);
      } else {
        const [existing] = await db
          .select({ id: users.id })
          .from(users)
          .where(eq(users.email, email))
          .limit(1);
        if (existing) userIdMap.set(Number(row.id), existing.id);
      }
    }
    console.log(`Clientes procesados: ${userIdMap.size}`);

    const [legacyOrders] = await conn.query("SELECT * FROM ordenes");
    let ordersCount = 0;
    for (const row of legacyOrders) {
      const customerId = userIdMap.get(Number(row.id_cliente));
      if (!customerId) continue;

      const coords = String(row.coordenadas_gps ?? "").split(",");
      const lat = coords.length === 2 ? Number.parseFloat(coords[0]) : null;
      const lng = coords.length === 2 ? Number.parseFloat(coords[1]) : null;
      const productsSub = Number(row.subtotal_productos ?? 0);
      const serviceSub = Number(row.costo_servicio_final ?? 0);
      const status = mapLegacyStatus(String(row.estatus ?? "Pendiente"));
      const folio = `SC-LEG-${String(row.id_orden).padStart(4, "0")}`;

      const [inserted] = await db
        .insert(orders)
        .values({
          folio,
          trackingToken: crypto.randomBytes(18).toString("base64url"),
          customerId,
          serviceTypeId: defaultService.id,
          status,
          address: String(row.direccion_entrega ?? ""),
          lat: Number.isFinite(lat) ? lat : null,
          lng: Number.isFinite(lng) ? lng : null,
          siteSpecs: {
            floorCode: "legacy",
            floorLabel: "Migrado",
            electricalCode: "legacy",
            electricalLabel: "Migrado",
            mountCode: "legacy",
            mountLabel: "Migrado",
            additionalNotes: `Importado de orden PHP #${row.id_orden}`,
          },
          productsSubtotalMxn: productsSub.toFixed(2),
          serviceSubtotalMxn: serviceSub.toFixed(2),
          extrasSubtotalMxn: "0.00",
          discountMxn: "0.00",
          totalMxn: (productsSub + serviceSub).toFixed(2),
          scheduledDate: row.fecha_programada
            ? String(row.fecha_programada).slice(0, 10)
            : null,
          createdAt: row.fecha_creacion
            ? new Date(row.fecha_creacion)
            : new Date(),
        })
        .onConflictDoNothing({ target: orders.folio })
        .returning({ id: orders.id });

      if (inserted) {
        ordersCount++;
        await db.insert(orderStatusHistory).values({
          orderId: inserted.id,
          fromStatus: null,
          toStatus: status,
          note: "Registro migrado desde MySQL legado.",
        });
      }
    }
    console.log(`Órdenes migradas: ${ordersCount}`);

    const [legacyReviews] = await conn.query("SELECT * FROM `reseñas`");
    for (const row of legacyReviews) {
      await db.insert(reviews).values({
        authorName: String(row.nombre_cliente ?? "Cliente").trim(),
        rating: Math.min(5, Math.max(1, Number(row.estrellas ?? 5))),
        comment: String(row.comentario ?? "").trim(),
        status: Number(row.aprobada) === 1 ? "approved" : "pending",
        isVerified: false,
      });
    }
    console.log(`Reseñas migradas: ${legacyReviews.length}`);
  } finally {
    await conn.end();
    await closeDb();
  }
}

run().catch((err) => {
  console.error("Error durante la migración:", err);
  process.exitCode = 1;
});
