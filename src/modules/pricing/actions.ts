"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/core/db";
import { logger } from "@/core/observability/logger";
import { requireAdmin } from "@/core/security/guards";
import { checkRateLimit } from "@/core/security/rate-limit";
import { toMoneyString } from "@/core/utils/format";
import { recordAuditLog } from "@/modules/admin/audit";
import { coupons, pricingRules, serviceTypes } from "./schema";
import { validateCouponCode, type CouponLookupResult } from "./service";
import {
  createCouponSchema,
  createExtraRuleSchema,
  updatePricingRuleSchema,
  updateServiceTypeSchema,
} from "./validators";

export interface PricingActionState {
  status: "idle" | "success" | "error";
  message?: string;
}

function slugifyCode(label: string): string {
  const base = label
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 32);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `extra_${base || "concepto"}_${suffix}`;
}

export async function updateServiceTypeAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const parsed = updateServiceTypeSchema.safeParse({
    id: String(formData.get("id") ?? ""),
    name: String(formData.get("name") ?? ""),
    description: String(formData.get("description") ?? ""),
    basePriceMxn: formData.get("basePriceMxn"),
    estimatedMinutes: formData.get("estimatedMinutes"),
    isActive: formData.get("isActive") === "on",
  });
  if (!parsed.success) return;

  try {
    const db = getDb();
    await db
      .update(serviceTypes)
      .set({
        name: parsed.data.name,
        description: parsed.data.description,
        basePriceMxn: toMoneyString(parsed.data.basePriceMxn),
        estimatedMinutes: parsed.data.estimatedMinutes,
        isActive: parsed.data.isActive,
      })
      .where(eq(serviceTypes.id, parsed.data.id));

    await recordAuditLog({
      actorId: admin.id,
      action: "service_type.updated",
      entity: "service_types",
      entityId: parsed.data.id,
      diff: { basePriceMxn: parsed.data.basePriceMxn, isActive: parsed.data.isActive },
    });

    revalidatePath("/admin/precios");
    revalidatePath("/servicios");
    revalidatePath("/cotizador");
  } catch (err) {
    logger.error("service_type_update_failed", err);
  }
}

export async function updatePricingRuleAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const parsed = updatePricingRuleSchema.safeParse({
    id: String(formData.get("id") ?? ""),
    label: String(formData.get("label") ?? ""),
    amountMxn: formData.get("amountMxn"),
    isActive: formData.get("isActive") === "on",
  });
  if (!parsed.success) return;

  try {
    const db = getDb();
    await db
      .update(pricingRules)
      .set({
        label: parsed.data.label,
        amountMxn: toMoneyString(parsed.data.amountMxn),
        isActive: parsed.data.isActive,
        updatedAt: new Date(),
      })
      .where(eq(pricingRules.id, parsed.data.id));

    await recordAuditLog({
      actorId: admin.id,
      action: "pricing_rule.updated",
      entity: "pricing_rules",
      entityId: parsed.data.id,
      diff: { amountMxn: parsed.data.amountMxn, isActive: parsed.data.isActive },
    });

    revalidatePath("/admin/precios");
    revalidatePath("/cotizador");
  } catch (err) {
    logger.error("pricing_rule_update_failed", err);
  }
}

export async function createExtraRuleAction(
  _prev: PricingActionState,
  formData: FormData
): Promise<PricingActionState> {
  const admin = await requireAdmin();
  const parsed = createExtraRuleSchema.safeParse({
    label: String(formData.get("label") ?? ""),
    helperText: String(formData.get("helperText") ?? ""),
    amountMxn: formData.get("amountMxn"),
  });
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  try {
    const db = getDb();
    const code = slugifyCode(parsed.data.label);
    const [created] = await db
      .insert(pricingRules)
      .values({
        category: "extra",
        code,
        label: parsed.data.label,
        helperText: parsed.data.helperText || null,
        amountMxn: toMoneyString(parsed.data.amountMxn),
        isActive: true,
        sortOrder: 50,
      })
      .returning({ id: pricingRules.id });

    await recordAuditLog({
      actorId: admin.id,
      action: "pricing_rule.created",
      entity: "pricing_rules",
      entityId: created?.id ?? code,
      diff: { label: parsed.data.label, amountMxn: parsed.data.amountMxn },
    });

    revalidatePath("/admin/precios");
    revalidatePath("/cotizador");
    return { status: "success", message: "Material / extra agregado al cotizador." };
  } catch (err) {
    logger.error("pricing_rule_create_failed", err);
    return { status: "error", message: "No se pudo crear el concepto extra." };
  }
}

export async function createCouponAction(
  _prev: PricingActionState,
  formData: FormData
): Promise<PricingActionState> {
  const admin = await requireAdmin();
  const parsed = createCouponSchema.safeParse({
    code: String(formData.get("code") ?? ""),
    description: String(formData.get("description") ?? ""),
    discountType: String(formData.get("discountType") ?? "percent"),
    value: formData.get("value"),
    minOrderMxn: formData.get("minOrderMxn") ?? 0,
    maxUses: String(formData.get("maxUses") ?? ""),
    expiresAt: String(formData.get("expiresAt") ?? ""),
  });
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Revisa los campos." };
  }

  try {
    const db = getDb();
    const [created] = await db
      .insert(coupons)
      .values({
        code: parsed.data.code,
        description: parsed.data.description,
        discountType: parsed.data.discountType,
        value: toMoneyString(parsed.data.value),
        minOrderMxn: toMoneyString(parsed.data.minOrderMxn),
        maxUses: parsed.data.maxUses,
        expiresAt: parsed.data.expiresAt,
        isActive: true,
      })
      .returning({ id: coupons.id });

    await recordAuditLog({
      actorId: admin.id,
      action: "coupon.created",
      entity: "coupons",
      entityId: created?.id ?? parsed.data.code,
      diff: { code: parsed.data.code, discountType: parsed.data.discountType, value: parsed.data.value },
    });

    revalidatePath("/admin/cupones");
    return { status: "success", message: `Cupón ${parsed.data.code} creado.` };
  } catch (err) {
    logger.error("coupon_create_failed", err);
    return { status: "error", message: "No se pudo crear el cupón (verifica que el código no exista)." };
  }
}

export async function toggleCouponAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const nextActive = formData.get("nextActive") === "true";
  if (!id) return;

  try {
    const db = getDb();
    await db.update(coupons).set({ isActive: nextActive }).where(eq(coupons.id, id));
    await recordAuditLog({
      actorId: admin.id,
      action: nextActive ? "coupon.enabled" : "coupon.disabled",
      entity: "coupons",
      entityId: id,
    });
    revalidatePath("/admin/cupones");
  } catch (err) {
    logger.error("coupon_toggle_failed", err);
  }
}

export async function deleteCouponAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  try {
    const db = getDb();
    await db.delete(coupons).where(eq(coupons.id, id));
    await recordAuditLog({
      actorId: admin.id,
      action: "coupon.deleted",
      entity: "coupons",
      entityId: id,
    });
    revalidatePath("/admin/cupones");
  } catch (err) {
    logger.error("coupon_delete_failed", err);
  }
}

export async function validateCouponAction(
  code: string,
  grossMxn: number
): Promise<CouponLookupResult> {
  const rl = await checkRateLimit("coupon");
  if (!rl.allowed) {
    return { valid: false, reason: "Demasiados intentos. Espera un momento." };
  }
  return validateCouponCode(code, grossMxn);
}
