import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/core/db";
import { logger } from "@/core/observability/logger";
import { checkRateLimit } from "@/core/security/rate-limit";
import { uploadPrivateAsset } from "@/core/storage/blob";
import { toMoneyNumber, toMoneyString } from "@/core/utils/format";
import { getCurrentAppUser } from "@/modules/auth/service";
import { orders } from "@/modules/orders/schema";
import { payments } from "@/modules/payments/schema";

export const dynamic = "force-dynamic";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);
const MAX_BYTES = 4 * 1024 * 1024;

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentAppUser();
    if (!user) {
      return Response.json({ error: "No autenticado" }, { status: 401 });
    }

    const rl = await checkRateLimit("mutation", `receipt:${user.id}`);
    if (!rl.allowed) {
      return Response.json(
        { error: "Demasiados intentos. Espera un momento." },
        { status: 429 }
      );
    }

    const { id } = await context.params;
    const orderId = Number.parseInt(id, 10);
    if (!Number.isFinite(orderId) || orderId <= 0) {
      return Response.json({ error: "ID de orden inválido" }, { status: 400 });
    }

    const db = getDb();
    const whereClause =
      user.role === "admin"
        ? eq(orders.id, orderId)
        : and(eq(orders.id, orderId), eq(orders.customerId, user.id));

    const [order] = await db.select().from(orders).where(whereClause).limit(1);
    if (!order) {
      return Response.json({ error: "Orden no encontrada" }, { status: 404 });
    }
    if (order.status === "cancelado") {
      return Response.json(
        { error: "No se pueden subir comprobantes a una orden cancelada." },
        { status: 400 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");
    const amountRaw = String(formData.get("amountMxn") ?? "");
    const reference = String(formData.get("reference") ?? "").trim().slice(0, 80);

    const amountMxn = toMoneyNumber(Number.parseFloat(amountRaw));
    if (!Number.isFinite(amountMxn) || amountMxn <= 0 || amountMxn > 500000) {
      return Response.json(
        { error: "Ingresa un monto transferido válido mayor a 0." },
        { status: 400 }
      );
    }

    if (!(file instanceof File)) {
      return Response.json(
        { error: "Adjunta la imagen o PDF del comprobante." },
        { status: 400 }
      );
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return Response.json(
        { error: "Formato no permitido. Usa JPG, PNG, WEBP o PDF." },
        { status: 400 }
      );
    }
    if (file.size === 0 || file.size > MAX_BYTES) {
      return Response.json(
        { error: "El comprobante debe pesar máximo 4 MB." },
        { status: 400 }
      );
    }

    const safeName = file.name
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "-")
      .slice(-60);
    const blob = await uploadPrivateAsset(
      `receipts/${order.folio}/${safeName || "comprobante"}`,
      file,
      file.type
    );

    const [created] = await db
      .insert(payments)
      .values({
        orderId: order.id,
        provider: "transfer",
        amountMxn: toMoneyString(amountMxn),
        reference,
        receiptBlobPathname: blob.pathname,
        receiptFileName: file.name.slice(0, 120),
        receiptContentType: file.type,
        status: "pending",
        submittedBy: user.id,
      })
      .returning();

    logger.info("payment_receipt_uploaded", {
      orderId: order.id,
      paymentId: created?.id,
      amountMxn,
      userId: user.id,
    });

    revalidatePath(`/ordenes/${order.id}`);
    revalidatePath(`/admin/ordenes/${order.id}`);
    revalidatePath("/admin/pagos");
    revalidatePath("/admin");

    return Response.json({
      payment: created,
      message: "Comprobante enviado correctamente. Queda pendiente de validación.",
    });
  } catch (err) {
    logger.error("payment_receipt_upload_failed", err);
    return Response.json(
      { error: "Error interno al subir el comprobante." },
      { status: 500 }
    );
  }
}
