import type { PaymentStatus } from "@/core/config/constants";
import { toMoneyNumber } from "@/core/utils/format";

export interface PaymentEntryLike {
  amountMxn: number | string;
  status: "pending" | "succeeded" | "failed" | "refunded";
}

export interface PaymentSummary {
  totalMxn: number;
  paidMxn: number;
  pendingMxn: number;
  remainingMxn: number;
  suggestedDepositMxn: number;
  paymentStatus: PaymentStatus;
}

export function derivePaymentStatus(params: {
  totalMxn: number;
  paidMxn: number;
  hasRefunded?: boolean;
}): PaymentStatus {
  const total = toMoneyNumber(Math.max(0, params.totalMxn));
  const paid = toMoneyNumber(Math.max(0, params.paidMxn));

  if (paid <= 0 && params.hasRefunded) {
    return "refunded";
  }
  if (total > 0 && paid + 0.01 >= total) {
    return "paid";
  }
  if (paid > 0) {
    return "deposit_paid";
  }
  return "unpaid";
}

export function computePaymentSummary(params: {
  orderTotalMxn: number | string;
  entries: PaymentEntryLike[];
  depositPercent?: number;
}): PaymentSummary {
  const totalMxn = toMoneyNumber(Math.max(0, toMoneyNumber(params.orderTotalMxn)));
  let paidMxn = 0;
  let pendingMxn = 0;
  let hasRefunded = false;

  for (const entry of params.entries) {
    const amt = toMoneyNumber(Math.max(0, toMoneyNumber(entry.amountMxn)));
    if (entry.status === "succeeded") {
      paidMxn = toMoneyNumber(paidMxn + amt);
    } else if (entry.status === "pending") {
      pendingMxn = toMoneyNumber(pendingMxn + amt);
    } else if (entry.status === "refunded") {
      hasRefunded = true;
    }
  }

  const remainingMxn = toMoneyNumber(Math.max(0, totalMxn - paidMxn));
  const pct = Math.min(100, Math.max(0, params.depositPercent ?? 30));
  const rawDeposit = toMoneyNumber((totalMxn * pct) / 100);
  const suggestedDepositMxn =
    remainingMxn <= 0
      ? 0
      : paidMxn > 0
        ? remainingMxn
        : Math.min(remainingMxn, rawDeposit > 0 ? rawDeposit : remainingMxn);

  const paymentStatus = derivePaymentStatus({ totalMxn, paidMxn, hasRefunded });

  return {
    totalMxn,
    paidMxn,
    pendingMxn,
    remainingMxn,
    suggestedDepositMxn,
    paymentStatus,
  };
}
