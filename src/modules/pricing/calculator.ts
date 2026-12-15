import { toMoneyNumber } from "@/core/utils/format";

export interface PricingRuleDto {
  id: string;
  category: "floor" | "electrical" | "mount" | "distance" | "extra" | "b2b";
  code: string;
  label: string;
  helperText: string | null;
  amountMxn: number;
  isPercentage: boolean;
}

export interface ServiceTypeDto {
  id: string;
  slug: string;
  name: string;
  description: string;
  basePriceMxn: number;
  estimatedMinutes: number;
}

export interface QuoteCalculationInput {
  serviceBasePriceMxn: number;
  serviceName: string;
  product?: {
    id: string;
    name: string;
    unitPriceMxn: number;
    quantity?: number;
  } | null;
  selectedRules: PricingRuleDto[];
  discountMxn?: number;
}

export interface QuoteLineItem {
  itemType: "product" | "service" | "extra";
  productId: string | null;
  code: string;
  name: string;
  unitPriceMxn: number;
  quantity: number;
  lineTotalMxn: number;
}

export interface QuoteCalculationResult {
  items: QuoteLineItem[];
  productsSubtotalMxn: number;
  serviceSubtotalMxn: number;
  extrasSubtotalMxn: number;
  discountMxn: number;
  totalMxn: number;
}

export function calculateQuote(
  input: QuoteCalculationInput
): QuoteCalculationResult {
  const items: QuoteLineItem[] = [];

  let productsSubtotalMxn = 0;
  if (input.product) {
    const qty = Math.max(1, Math.floor(input.product.quantity ?? 1));
    const unit = toMoneyNumber(Math.max(0, input.product.unitPriceMxn));
    const lineTotal = toMoneyNumber(unit * qty);
    productsSubtotalMxn = lineTotal;
    items.push({
      itemType: "product",
      productId: input.product.id,
      code: `product:${input.product.id}`,
      name: input.product.name,
      unitPriceMxn: unit,
      quantity: qty,
      lineTotalMxn: lineTotal,
    });
  }

  const serviceSubtotalMxn = toMoneyNumber(Math.max(0, input.serviceBasePriceMxn));
  items.push({
    itemType: "service",
    productId: null,
    code: "service:base",
    name: input.serviceName,
    unitPriceMxn: serviceSubtotalMxn,
    quantity: 1,
    lineTotalMxn: serviceSubtotalMxn,
  });

  let extrasSubtotalMxn = 0;
  for (const rule of input.selectedRules) {
    const rawAmount = rule.isPercentage
      ? (serviceSubtotalMxn * rule.amountMxn) / 100
      : rule.amountMxn;
    const amount = toMoneyNumber(Math.max(0, rawAmount));
    if (amount > 0) {
      extrasSubtotalMxn = toMoneyNumber(extrasSubtotalMxn + amount);
      items.push({
        itemType: "extra",
        productId: null,
        code: rule.code,
        name: rule.label,
        unitPriceMxn: amount,
        quantity: 1,
        lineTotalMxn: amount,
      });
    }
  }

  const gross = toMoneyNumber(
    productsSubtotalMxn + serviceSubtotalMxn + extrasSubtotalMxn
  );
  const discountMxn = toMoneyNumber(
    Math.min(gross, Math.max(0, input.discountMxn ?? 0))
  );
  const totalMxn = toMoneyNumber(Math.max(0, gross - discountMxn));

  return {
    items,
    productsSubtotalMxn,
    serviceSubtotalMxn,
    extrasSubtotalMxn,
    discountMxn,
    totalMxn,
  };
}
