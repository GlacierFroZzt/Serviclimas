import { and, asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/core/db";
import { toMoneyNumber } from "@/core/utils/format";
import { coupons, pricingRules, serviceTypes, type CouponRecord } from "./schema";
import type {
  AppliedCouponInput,
  PricingRuleDto,
  ServiceTypeDto,
} from "./calculator";

export interface PricingCatalog {
  services: ServiceTypeDto[];
  floorRules: PricingRuleDto[];
  electricalRules: PricingRuleDto[];
  mountRules: PricingRuleDto[];
  extraRules: PricingRuleDto[];
  allRules: PricingRuleDto[];
}

export async function getActivePricingCatalog(): Promise<PricingCatalog> {
  const db = getDb();

  const [serviceRows, ruleRows] = await Promise.all([
    db
      .select()
      .from(serviceTypes)
      .where(eq(serviceTypes.isActive, true))
      .orderBy(asc(serviceTypes.sortOrder), asc(serviceTypes.name)),
    db
      .select()
      .from(pricingRules)
      .where(eq(pricingRules.isActive, true))
      .orderBy(asc(pricingRules.sortOrder), asc(pricingRules.label)),
  ]);

  const services: ServiceTypeDto[] = serviceRows.map((s) => ({
    id: s.id,
    slug: s.slug,
    name: s.name,
    description: s.description,
    basePriceMxn: toMoneyNumber(s.basePriceMxn),
    estimatedMinutes: s.estimatedMinutes,
    isActive: s.isActive,
    sortOrder: s.sortOrder,
  }));

  const allRules: PricingRuleDto[] = ruleRows.map((r) => ({
    id: r.id,
    category: r.category,
    code: r.code,
    label: r.label,
    helperText: r.helperText,
    amountMxn: toMoneyNumber(r.amountMxn),
    isPercentage: r.isPercentage,
    isActive: r.isActive,
    sortOrder: r.sortOrder,
  }));

  return {
    services,
    floorRules: allRules.filter((r) => r.category === "floor"),
    electricalRules: allRules.filter((r) => r.category === "electrical"),
    mountRules: allRules.filter((r) => r.category === "mount"),
    extraRules: allRules.filter((r) => r.category === "extra"),
    allRules,
  };
}

export async function listAllPricingForAdmin() {
  const db = getDb();
  const [services, rules] = await Promise.all([
    db
      .select()
      .from(serviceTypes)
      .orderBy(asc(serviceTypes.sortOrder), asc(serviceTypes.name)),
    db
      .select()
      .from(pricingRules)
      .orderBy(
        asc(pricingRules.category),
        asc(pricingRules.sortOrder),
        asc(pricingRules.label)
      ),
  ]);
  return { services, rules };
}

export async function getServiceTypeById(
  id: string
): Promise<ServiceTypeDto | null> {
  const db = getDb();
  const [row] = await db
    .select()
    .from(serviceTypes)
    .where(and(eq(serviceTypes.id, id), eq(serviceTypes.isActive, true)))
    .limit(1);
  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    basePriceMxn: toMoneyNumber(row.basePriceMxn),
    estimatedMinutes: row.estimatedMinutes,
  };
}

export type CouponLookupResult =
  | { valid: true; coupon: AppliedCouponInput; description: string }
  | { valid: false; reason: string };

export async function validateCouponCode(
  rawCode: string,
  orderGrossMxn?: number
): Promise<CouponLookupResult> {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { valid: false, reason: "Ingresa un código de cupón." };
  }

  const db = getDb();
  const [row] = await db
    .select()
    .from(coupons)
    .where(eq(coupons.code, code))
    .limit(1);

  if (!row || !row.isActive) {
    return { valid: false, reason: "El cupón no existe o no está activo." };
  }
  if (row.expiresAt && row.expiresAt.getTime() < Date.now()) {
    return { valid: false, reason: "Este cupón ya venció." };
  }
  if (row.maxUses !== null && row.usedCount >= row.maxUses) {
    return { valid: false, reason: "Este cupón alcanzó su límite de usos." };
  }

  const minOrderMxn = toMoneyNumber(row.minOrderMxn);
  if (orderGrossMxn !== undefined && orderGrossMxn < minOrderMxn) {
    return {
      valid: false,
      reason: `Requiere un monto mínimo de $${minOrderMxn.toFixed(2)} MXN.`,
    };
  }

  return {
    valid: true,
    description: row.description,
    coupon: {
      id: row.id,
      code: row.code,
      discountType: row.discountType,
      value: toMoneyNumber(row.value),
      minOrderMxn,
    },
  };
}

export async function listCouponsForAdmin(): Promise<
  Array<CouponRecord & { isExpired: boolean }>
> {
  const db = getDb();
  const rows = await db.select().from(coupons).orderBy(desc(coupons.createdAt));
  const now = Date.now();
  return rows.map((c) => ({
    ...c,
    isExpired: c.expiresAt !== null && c.expiresAt.getTime() < now,
  }));
}
