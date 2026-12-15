import { logger } from "@/core/observability/logger";
import { getPrivateAsset } from "@/core/storage/blob";
import { getCurrentAppUser } from "@/modules/auth/service";
import { getPaymentWithOwner } from "@/modules/payments/service";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentAppUser();
    if (!user) {
      return Response.json({ error: "No autenticado" }, { status: 401 });
    }

    const { id } = await context.params;
    const record = await getPaymentWithOwner(id).catch(() => null);
    if (!record) {
      return Response.json({ error: "Pago no encontrado" }, { status: 404 });
    }

    if (user.role !== "admin" && record.orderCustomerId !== user.id) {
      return Response.json({ error: "Acceso denegado" }, { status: 403 });
    }

    const pathname = record.payment.receiptBlobPathname;
    if (!pathname) {
      return Response.json(
        { error: "Este pago no tiene archivo adjunto." },
        { status: 404 }
      );
    }

    const result = await getPrivateAsset(pathname);
    if (!result || result.statusCode !== 200) {
      return Response.json(
        { error: "Archivo no disponible en almacenamiento privado." },
        { status: 404 }
      );
    }

    const filename = (record.payment.receiptFileName ?? `comprobante-${record.orderFolio}`)
      .replace(/[^a-zA-Z0-9._-]+/g, "_")
      .slice(0, 80);

    return new Response(result.stream, {
      status: 200,
      headers: {
        "Content-Type":
          record.payment.receiptContentType ??
          result.blob.contentType ??
          "application/octet-stream",
        "Content-Disposition": `inline; filename="${filename}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    logger.error("payment_receipt_stream_failed", err);
    return Response.json(
      { error: "No se pudo cargar el comprobante." },
      { status: 500 }
    );
  }
}
