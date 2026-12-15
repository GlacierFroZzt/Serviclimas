import { logger } from "@/core/observability/logger";
import { getCurrentAppUser } from "@/modules/auth/service";
import { generateOrderPdf } from "@/modules/orders/pdf";
import { getOrderDetail } from "@/modules/orders/service";
import { getBusinessSettings } from "@/modules/settings/service";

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
    const orderId = Number.parseInt(id, 10);
    if (!Number.isFinite(orderId) || orderId <= 0) {
      return Response.json({ error: "ID de orden inválido" }, { status: 400 });
    }

    const detail = await getOrderDetail({
      orderId,
      customerId: user.role === "admin" ? undefined : user.id,
    });

    if (!detail) {
      return Response.json({ error: "Orden no encontrada" }, { status: 404 });
    }

    const business = await getBusinessSettings();
    const bytes = await generateOrderPdf(detail, business);
    const filename = `cotizacion-${detail.order.folio.toLowerCase()}.pdf`;

    return new Response(Buffer.from(bytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    logger.error("order_pdf_failed", err);
    return Response.json(
      { error: "No se pudo generar el PDF de la orden." },
      { status: 500 }
    );
  }
}
