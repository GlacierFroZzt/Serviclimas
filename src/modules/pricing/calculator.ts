import { toMoneyNumber } from "@/core/utils/format";

export interface PricingRuleDto {
  id: string;
  category: "floor" | "electrical" | "mount" | "distance" | "extra" | "b2b";
  code: string;
  label: string;
  helperText: string | null;
  amountMxn: number;
  isPercentage: boolean;
  isActive?: boolean;
  sortOrder?: number;
}

export interface ServiceTypeDto {
  id: string;
  slug: string;
  name: string;
  description: string;
  basePriceMxn: number;
  estimatedMinutes: number;
  isActive?: boolean;
  sortOrder?: number;
}

export interface AppliedCouponInput {
  id: string;
  code: string;
  discountType: "fixed" | "percent";
  value: number;
  minOrderMxn: number;
}

export interface QuoteCalculationInput {
  serviceBasePriceMxn: number;
  serviceName: string;
  unitQuantity?: number;
  product?: {
    id: string;
    name: string;
    unitPriceMxn: number;
    quantity?: number;
  } | null;
  selectedRules: PricingRuleDto[];
  extraItems?: { rule: PricingRuleDto; quantity: number }[];
  distanceSurchargeMxn?: number;
  distanceKm?: number;
  isBusinessCustomer?: boolean;
  b2bDiscountPercent?: number;
  volumeDiscountMinQty?: number;
  volumeDiscountPercent?: number;
  coupon?: AppliedCouponInput | null;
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
  distanceSurchargeMxn: number;
  volumeDiscountMxn: number;
  b2bDiscountMxn: number;
  couponDiscountMxn: number;
  discountMxn: number;
  totalMxn: number;
  couponEligible: boolean;
}

export function calculateQuote(
  input: QuoteCalculationInput
): QuoteCalculationResult {
  const items: QuoteLineItem[] = [];
  const unitQty = Math.max(1, Math.min(20, Math.floor(input.unitQuantity ?? 1)));

  let productsSubtotalMxn = 0;
  if (input.product) {
    const qty = Math.max(
      1,
      Math.min(20, Math.floor(input.product.quantity ?? unitQty))
    );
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

  const serviceUnit = toMoneyNumber(Math.max(0, input.serviceBasePriceMxn));
  const serviceSubtotalMxn = toMoneyNumber(serviceUnit * unitQty);
  items.push({
    itemType: "service",
    productId: null,
    code: "service:base",
    name: input.serviceName,
    unitPriceMxn: serviceUnit,
    quantity: unitQty,
    lineTotalMxn: serviceSubtotalMxn,
  });

  let extrasSubtotalMxn = 0;
  for (const rule of input.selectedRules) {
    const rawAmount = rule.isPercentage
      ? (serviceUnit * rule.amountMxn) / 100
      : rule.amountMxn;
    const unitAmount = toMoneyNumber(Math.max(0, rawAmount));
    if (unitAmount > 0) {
      const qty =
        rule.category === "floor" ||
        rule.category === "electrical" ||
        rule.category === "mount"
          ? unitQty
          : 1;
      const lineTotal = toMoneyNumber(unitAmount * qty);
      extrasSubtotalMxn = toMoneyNumber(extrasSubtotalMxn + lineTotal);
      items.push({
        itemType: "extra",
        productId: null,
        code: rule.code,
        name: rule.label,
        unitPriceMxn: unitAmount,
        quantity: qty,
        lineTotalMxn: lineTotal,
      });
    }
  }

  for (const extra of input.extraItems ?? []) {
    const qty = Math.max(0, Math.min(50, Math.floor(extra.quantity)));
    if (qty <= 0) continue;
    const unitAmount = toMoneyNumber(Math.max(0, extra.rule.amountMxn));
    if (unitAmount <= 0) continue;
    const lineTotal = toMoneyNumber(unitAmount * qty);
    extrasSubtotalMxn = toMoneyNumber(extrasSubtotalMxn + lineTotal);
    items.push({
      itemType: "extra",
      productId: null,
      code: extra.rule.code,
      name: extra.rule.label,
      unitPriceMxn: unitAmount,
      quantity: qty,
      lineTotalMxn: lineTotal,
    });
  }

  const distanceSurchargeMxn = toMoneyNumber(
    Math.max(0, input.distanceSurchargeMxn ?? 0)
  );
  if (distanceSurchargeMxn > 0) {
    extrasSubtotalMxn = toMoneyNumber(extrasSubtotalMxn + distanceSurchargeMxn);
    items.push({
      itemType: "extra",
      productId: null,
      code: "distance:surcharge",
      name:
        input.distanceKm !== undefined
          ? `Traslado foráneo (${input.distanceKm.toFixed(1)} km)`
          : "Traslado fuera de radio base",
      unitPriceMxn: distanceSurchargeMxn,
      quantity: 1,
      lineTotalMxn: distanceSurchargeMxn,
    });
  }

  const gross = toMoneyNumber(
    productsSubtotalMxn + serviceSubtotalMxn + extrasSubtotalMxn
  );

  // Automatic volume discount (applies on service + site/material extras, excluding hardware).
  const serviceAndExtras = toMoneyNumber(serviceSubtotalMxn + extrasSubtotalMxn);
  const minVolQty = input.volumeDiscountMinQty ?? 3;
  const volPct = Math.max(0, Math.min(50, input.volumeDiscountPercent ?? 0));
  const volumeDiscountMxn =
    unitQty >= minVolQty && volPct > 0
      ? toMoneyNumber((serviceAndExtras * volPct) / 100)
      : 0;

  // Automatic B2B discount on remaining service+extras after volume discount.
  const b2bPct = Math.max(0, Math.min(50, input.b2bDiscountPercent ?? 0));
  const b2bBase = Math.max(0, serviceAndExtras - volumeDiscountMxn);
  const b2bDiscountMxn =
    input.isBusinessCustomer && b2bPct > 0
      ? toMoneyNumber((b2bBase * b2bPct) / 100)
      : 0;

  // Promotional coupon applies over the full gross subtotal if minimum met.
  const subtotalBeforeCoupon = Math.max(
    0,
    gross - volumeDiscountMxn - b2bDiscountMxn
  );
  let couponDiscountMxn = 0;
  let couponEligible = false;
  if (input.coupon) {
    couponEligible = gross >= input.coupon.minOrderMxn;
    if (couponEligible) {
      couponDiscountMxn =
        input.coupon.discountType === "percent"
          ? toMoneyNumber((subtotalBeforeCoupon * input.coupon.value) / 100)
          : toMoneyNumber(input.coupon.value);
    }
  }

  const manualDiscount = toMoneyNumber(Math.max(0, input.discountMxn ?? 0));
  const discountMxn = toMoneyNumber(
    Math.min(
      gross,
      volumeDiscountMxn + b2bDiscountMxn + couponDiscountMxn + manualDiscount
    )
  );
  const totalMxn = toMoneyNumber(Math.max(0, gross - discountMxn));

  return {
    items,
    productsSubtotalMxn,
    serviceSubtotalMxn,
    extrasSubtotalMxn,
    distanceSurchargeMxn,
    volumeDiscountMxn,
    b2bDiscountMxn,
    couponDiscountMxn,
    discountMxn,
    totalMxn,
    couponEligible,
  };
}
