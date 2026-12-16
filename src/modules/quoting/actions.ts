"use server";

import crypto from "node:crypto";
import { and, eq, isNull, lt, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ScheduledSlot } from "@/core/config/constants";
import { getDb } from "@/core/db";
import { logger } from "@/core/observability/logger";
import { requireUser } from "@/core/security/guards";
import { verifyNotBot } from "@/core/security/botid";
import { checkRateLimit } from "@/core/security/rate-limit";
import { toMoneyString } from "@/core/utils/format";
import { getProductById } from "@/modules/catalog/service";
import { customerUnits } from "@/modules/maintenance/schema";
import {
  orderItems,
  orders,
  orderStatusHistory,
  type SiteSpecs,
} from "@/modules/orders/schema";
import { isSlotAvailableForBooking } from "@/modules/scheduling/service";
import { calculateQuote } from "@/modules/pricing/calculator";
import { evaluateCoverage } from "@/modules/pricing/geo";
import { coupons } from "@/modules/pricing/schema";
import {
  getActivePricingCatalog,
  validateCouponCode,
} from "@/modules/pricing/service";
import { getBusinessSettings } from "@/modules/settings/service";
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
  const isHuman = await verifyNotBot("create_quote");
  if (!isHuman) {
    return {
      status: "error",
      message: "No pudimos verificar tu solicitud. Recarga la página e intenta de nuevo.",
    };
  }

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
    unitQuantity: formData.get("unitQuantity") ?? 1,
    productId: String(formData.get("productId") ?? ""),
    floorCode: String(formData.get("floorCode") ?? ""),
    electricalCode: String(formData.get("electricalCode") ?? ""),
    mountCode: String(formData.get("mountCode") ?? ""),
    faultSymptom: String(formData.get("faultSymptom") ?? ""),
    couponCode: String(formData.get("couponCode") ?? ""),
    extrasJson: String(formData.get("extrasJson") ?? "[]"),
    address: String(formData.get("address") ?? ""),
    additionalNotes: String(formData.get("additionalNotes") ?? ""),
    lat: String(formData.get("lat") ?? ""),
    lng: String(formData.get("lng") ?? ""),
    scheduledDate: String(formData.get("scheduledDate") ?? ""),
    scheduledSlot: String(formData.get("scheduledSlot") ?? ""),
    requiresInvoice: formData.get("requiresInvoice") === "on",
    customerUnitId: String(formData.get("customerUnitId") ?? ""),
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
    const [pricing, business] = await Promise.all([
      getActivePricingCatalog(),
      getBusinessSettings(),
    ]);

    const service = pricing.services.find(
      (s) => s.id === parsed.data.serviceTypeId
    );
    if (!service) {
      return {
        status: "error",
        message: "El servicio seleccionado no está disponible.",
      };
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
        message:
          "Algunas especificaciones técnicas no son válidas. Recarga e intenta de nuevo.",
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

    // Validate preferred schedule slot against real capacity when chosen
    const preferredDate = parsed.data.scheduledDate;
    const preferredSlot = parsed.data.scheduledSlot as ScheduledSlot | null;
    if ((preferredDate && !preferredSlot) || (!preferredDate && preferredSlot)) {
      return {
        status: "error",
        message:
          "Si eliges fecha preferida, selecciona también el bloque horario (mañana o tarde).",
      };
    }
    if (preferredDate && preferredSlot) {
      const check = await isSlotAvailableForBooking(preferredDate, preferredSlot);
      if (!check.available) {
        return {
          status: "error",
          message: check.reason ?? "El horario seleccionado no está disponible.",
        };
      }
    }

    // Verify optional customer unit ownership (from /mis-equipos)
    let linkedUnit: { id: string; label: string } | null = null;
    if (parsed.data.customerUnitId) {
      const [unit] = await getDb()
        .select({
          id: customerUnits.id,
          customLabel: customerUnits.customLabel,
          locationLabel: customerUnits.locationLabel,
        })
        .from(customerUnits)
        .where(
          and(
            eq(customerUnits.id, parsed.data.customerUnitId),
            eq(customerUnits.customerId, user.id)
          )
        )
        .limit(1);
      if (unit) {
        linkedUnit = {
          id: unit.id,
          label: unit.locationLabel
            ? `${unit.customLabel} (${unit.locationLabel})`
            : unit.customLabel,
        };
      }
    }

    // Match optional extras strictly against active pricing_rules whitelist
    const extraItems = parsed.data.extrasJson
      .map((entry) => {
        const rule = pricing.extraRules.find((r) => r.code === entry.code);
        return rule ? { rule, quantity: entry.quantity } : null;
      })
      .filter((e): e is NonNullable<typeof e> => Boolean(e));

    // Distance & coverage surcharge
    const coverage =
      parsed.data.lat !== null && parsed.data.lng !== null
        ? evaluateCoverage(
            { lat: parsed.data.lat, lng: parsed.data.lng },
            {
              baseLat: business.baseLat,
              baseLng: business.baseLng,
              freeRadiusKm: business.freeRadiusKm,
              maxCoverageKm: business.maxCoverageKm,
              extraKmRateMxn: business.extraKmRateMxn,
            }
          )
        : null;

    // Validate coupon strictly on the server if provided
    let appliedCoupon = null;
    if (parsed.data.couponCode) {
      const lookup = await validateCouponCode(parsed.data.couponCode);
      if (!lookup.valid) {
        return {
          status: "error",
          message: `Cupón inválido: ${lookup.reason}`,
        };
      }
      appliedCoupon = lookup.coupon;
    }

    const calculation = calculateQuote({
      serviceBasePriceMxn: service.basePriceMxn,
      serviceName: service.name,
      unitQuantity: parsed.data.unitQuantity,
      product: selectedProduct
        ? {
            id: selectedProduct.id,
            name: selectedProduct.name,
            unitPriceMxn: selectedProduct.priceMxn,
            quantity: parsed.data.unitQuantity,
          }
        : null,
      selectedRules: [floorRule, electricalRule, mountRule],
      extraItems,
      distanceSurchargeMxn: coverage?.surchargeMxn ?? 0,
      distanceKm: coverage?.distanceKm,
      isBusinessCustomer: user.role === "empresa",
      b2bDiscountPercent: business.b2bDiscountPercent,
      volumeDiscountMinQty: business.volumeDiscountMinQty,
      volumeDiscountPercent: business.volumeDiscountPercent,
      coupon: appliedCoupon,
    });

    if (appliedCoupon && !calculation.couponEligible) {
      return {
        status: "error",
        message: `El cupón ${appliedCoupon.code} requiere un monto mínimo de $${appliedCoupon.minOrderMxn.toFixed(2)} MXN.`,
      };
    }

    const siteSpecs: SiteSpecs = {
      floorCode: floorRule.code,
      floorLabel: floorRule.label,
      electricalCode: electricalRule.code,
      electricalLabel: electricalRule.label,
      mountCode: mountRule.code,
      mountLabel: mountRule.label,
      additionalNotes: parsed.data.additionalNotes,
      ...(service.slug === "diagnostico-reparacion" && parsed.data.faultSymptom
        ? { faultSymptom: parsed.data.faultSymptom }
        : {}),
      ...(coverage
        ? {
            distanceKm: coverage.distanceKm,
            outOfStandardCoverage: coverage.outOfStandardCoverage,
          }
        : {}),
      ...(extraItems.length > 0
        ? {
            selectedExtras: extraItems.map((e) => ({
              code: e.rule.code,
              label: e.rule.label,
              quantity: e.quantity,
            })),
          }
        : {}),
      ...(linkedUnit
        ? {
            customerUnitId: linkedUnit.id,
            customerUnitLabel: linkedUnit.label,
          }
        : {}),
    };

    const tempFolio = `TMP-${crypto.randomUUID()}`;
    const trackingToken = crypto.randomBytes(18).toString("base64url");
    const db = getDb();

    createdOrderId = await db.transaction(async (tx) => {
      // Atomically claim a coupon use if applied
      let usedCouponId: string | null = null;
      let usedCouponCode: string | null = null;
      if (appliedCoupon) {
        const [claimed] = await tx
          .update(coupons)
          .set({ usedCount: sql`${coupons.usedCount} + 1` })
          .where(
            and(
              eq(coupons.id, appliedCoupon.id),
              eq(coupons.isActive, true),
              or(
                isNull(coupons.maxUses),
                lt(coupons.usedCount, coupons.maxUses)
              )
            )
          )
          .returning({ id: coupons.id, code: coupons.code });

        if (!claimed) {
          throw new Error("COUPON_EXHAUSTED");
        }
        usedCouponId = claimed.id;
        usedCouponCode = claimed.code;
      }

      const [inserted] = await tx
        .insert(orders)
        .values({
          folio: tempFolio,
          trackingToken,
          customerId: user.id,
          serviceTypeId: service.id,
          couponId: usedCouponId,
          couponCode: usedCouponCode,
          unitQuantity: parsed.data.unitQuantity,
          status: "pendiente",
          paymentStatus: "unpaid",
          address: parsed.data.address,
          lat: parsed.data.lat,
          lng: parsed.data.lng,
          distanceKm: coverage ? coverage.distanceKm.toFixed(2) : null,
          siteSpecs,
          productsSubtotalMxn: toMoneyString(calculation.productsSubtotalMxn),
          serviceSubtotalMxn: toMoneyString(calculation.serviceSubtotalMxn),
          extrasSubtotalMxn: toMoneyString(calculation.extrasSubtotalMxn),
          discountMxn: toMoneyString(calculation.discountMxn),
          totalMxn: toMoneyString(calculation.totalMxn),
          scheduledDate: preferredDate,
          scheduledSlot: preferredSlot,
          requiresInvoice: parsed.data.requiresInvoice,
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

      const noteParts = ["Solicitud creada desde el cotizador en línea."];
      if (coverage?.outOfStandardCoverage) {
        noteParts.push(
          `Nota: ubicación a ${coverage.distanceKm.toFixed(1)} km (fuera de radio estándar de ${business.maxCoverageKm} km).`
        );
      }

      await tx.insert(orderStatusHistory).values({
        orderId: inserted.id,
        fromStatus: null,
        toStatus: "pendiente",
        changedBy: user.id,
        note: noteParts.join(" "),
      });

      return inserted.id;
    });

    logger.info("order_created", {
      orderId: createdOrderId,
      userId: user.id,
      totalMxn: calculation.totalMxn,
      unitQuantity: parsed.data.unitQuantity,
      hasProduct: Boolean(selectedProduct),
      couponCode: appliedCoupon?.code ?? null,
    });

    revalidatePath("/perfil");
    revalidatePath("/admin");
    revalidatePath("/admin/ordenes");
    revalidatePath("/admin/agenda");
    revalidatePath("/admin/cupones");
  } catch (err) {
    if (err instanceof Error && err.message === "COUPON_EXHAUSTED") {
      return {
        status: "error",
        message: "El cupón acaba de alcanzar su límite de usos.",
      };
    }
    logger.error("order_create_failed", err, { userId: user.id });
    return {
      status: "error",
      message: "Ocurrió un error al registrar tu cotización. Intenta nuevamente.",
    };
  }

  redirect(`/ordenes/${createdOrderId}`);
}
