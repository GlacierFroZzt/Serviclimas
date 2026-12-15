import { and, asc, eq } from "drizzle-orm";
import { getDb } from "@/core/db";
import { toMoneyNumber } from "@/core/utils/format";
import { pricingRules, serviceTypes } from "./schema";
import type { PricingRuleDto, ServiceTypeDto } from "./calculator";

export interface PricingCatalog {
  services: ServiceTypeDto[];
  floorRules: PricingRuleDto[];
  electricalRules: PricingRuleDto[];
  mountRules: PricingRuleDto[];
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
  }));

  const allRules: PricingRuleDto[] = ruleRows.map((r) => ({
    id: r.id,
    category: r.category,
    code: r.code,
    label: r.label,
    helperText: r.helperText,
    amountMxn: toMoneyNumber(r.amountMxn),
    isPercentage: r.isPercentage,
  }));

  return {
    services,
    floorRules: allRules.filter((r) => r.category === "floor"),
    electricalRules: allRules.filter((r) => r.category === "electrical"),
    mountRules: allRules.filter((r) => r.category === "mount"),
    allRules,
  };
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
