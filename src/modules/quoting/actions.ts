"use server";

import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/core/db";
import { logger } from "@/core/observability/logger";
import { requireUser } from "@/core/security/guards";
import { checkRateLimit } from "@/core/security/rate-limit";
import { toMoneyString } from "@/core/utils/format";
import { getProductById } from "@/modules/catalog/service";
import {
  orderItems,
  orders,
  orderStatusHistory,
  type SiteSpecs,
} from "@/modules/orders/schema";
import { calculateQuote } from "@/modules/pricing/calculator";
import { getActivePricingCatalog } from "@/modules/pricing/service";
import { createQuoteSchema } from "./validators";

export interface QuoteActionState {
  status: "idle" | "error";
  message?: string;
  fieldErrors?: Record<string, string[]>;
}

function buildFolio(orderId: number): string {
  const year = new Date().getUTCFullYear();
  return `SC-${year}-${String(orderId).padStart(4, "0")}`;
}

export async function createQuoteAction(
  _prev: QuoteActionState,
  formData: FormData
): Promise<QuoteActionState> {
  const user = await requireUser("/login?redirect_url=/cotizador");

  const rl = await checkRateLimit("quote", `quote:${user.id}`);
  if (!rl.allowed) {
    return {
      status: "error",
      message: "Has enviado varias cotizaciones seguidas. Intenta en unos minutos.",
    };
  }

  const parsed = createQuoteSchema.safeParse({
    serviceTypeId: String(formData.get("serviceTypeId") ?? ""),
    productId: String(formData.get("productId") ?? ""),
    floorCode: String(formData.get("floorCode") ?? ""),
    electricalCode: String(formData.get("electricalCode") ?? ""),
    mountCode: String(formData.get("mountCode") ?? ""),
    address: String(formData.get("address") ?? ""),
    additionalNotes: String(formData.get("additionalNotes") ?? ""),
    lat: String(formData.get("lat") ?? ""),
    lng: String(formData.get("lng") ?? ""),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Revisa los datos marcados antes de confirmar.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  let createdOrderId: number | null = null;

  try {
    const pricing = await getActivePricingCatalog();
    const service = pricing.services.find(
      (s) => s.id === parsed.data.serviceTypeId
    );
    if (!service) {
      return { status: "error", message: "El servicio seleccionado no está disponible." };
    }

    const floorRule = pricing.floorRules.find(
      (r) => r.code === parsed.data.floorCode
    );
    const electricalRule = pricing.electricalRules.find(
      (r) => r.code === parsed.data.electricalCode
    );
    const mountRule = pricing.mountRules.find(
      (r) => r.code === parsed.data.mountCode
    );

    if (!floorRule || !electricalRule || !mountRule) {
      return {
        status: "error",
        message: "Algunas especificaciones técnicas no son válidas. Recarga e intenta de nuevo.",
      };
    }

    const selectedProduct = parsed.data.productId
      ? await getProductById(parsed.data.productId)
      : null;

    if (parsed.data.productId && !selectedProduct) {
      return {
        status: "error",
        message: "El equipo seleccionado ya no está disponible.",
      };
    }

    // Recompute all prices strictly on the server (never trust client totals).
    const calculation = calculateQuote({
      serviceBasePriceMxn: service.basePriceMxn,
      serviceName: service.name,
      product: selectedProduct
        ? {
            id: selectedProduct.id,
            name: selectedProduct.name,
            unitPriceMxn: selectedProduct.priceMxn,
            quantity: 1,
          }
        : null,
      selectedRules: [floorRule, electricalRule, mountRule],
    });

    const siteSpecs: SiteSpecs = {
      floorCode: floorRule.code,
      floorLabel: floorRule.label,
      electricalCode: electricalRule.code,
      electricalLabel: electricalRule.label,
      mountCode: mountRule.code,
      mountLabel: mountRule.label,
      additionalNotes: parsed.data.additionalNotes,
    };

    const tempFolio = `TMP-${crypto.randomUUID()}`;
    const trackingToken = crypto.randomBytes(18).toString("base64url");
    const db = getDb();

    createdOrderId = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(orders)
        .values({
          folio: tempFolio,
          trackingToken,
          customerId: user.id,
          serviceTypeId: service.id,
          status: "pendiente",
          paymentStatus: "unpaid",
          address: parsed.data.address,
          lat: parsed.data.lat,
          lng: parsed.data.lng,
          siteSpecs,
          productsSubtotalMxn: toMoneyString(calculation.productsSubtotalMxn),
          serviceSubtotalMxn: toMoneyString(calculation.serviceSubtotalMxn),
          extrasSubtotalMxn: toMoneyString(calculation.extrasSubtotalMxn),
          discountMxn: toMoneyString(calculation.discountMxn),
          totalMxn: toMoneyString(calculation.totalMxn),
        })
        .returning({ id: orders.id });

      if (!inserted) {
        throw new Error("No se devolvió el ID de la orden insertada");
      }

      const finalFolio = buildFolio(inserted.id);
      await tx
        .update(orders)
        .set({ folio: finalFolio })
        .where(eq(orders.id, inserted.id));

      await tx.insert(orderItems).values(
        calculation.items.map((item) => ({
          orderId: inserted.id,
          productId: item.productId,
          itemType: item.itemType,
          name: item.name,
          unitPriceMxn: toMoneyString(item.unitPriceMxn),
          quantity: item.quantity,
          metadata: { code: item.code },
        }))
      );

      await tx.insert(orderStatusHistory).values({
        orderId: inserted.id,
        fromStatus: null,
        toStatus: "pendiente",
        changedBy: user.id,
        note: "Solicitud creada desde el cotizador en línea.",
      });

      return inserted.id;
    });

    logger.info("order_created", {
      orderId: createdOrderId,
      userId: user.id,
      totalMxn: calculation.totalMxn,
      hasProduct: Boolean(selectedProduct),
    });

    revalidatePath("/perfil");
    revalidatePath("/admin");
    revalidatePath("/admin/ordenes");
  } catch (err) {
    logger.error("order_create_failed", err, { userId: user.id });
    return {
      status: "error",
      message: "Ocurrió un error al registrar tu cotización. Intenta nuevamente.",
    };
  }

  redirect(`/ordenes/${createdOrderId}`);
}
