import { describe, expect, it } from "vitest";
import { computePaymentSummary } from "./summary";

describe("computePaymentSummary", () => {
  it("calcula anticipo sugerido del 30% cuando no hay pagos", () => {
    const s = computePaymentSummary({
      orderTotalMxn: 2000,
      entries: [],
      depositPercent: 30,
    });
    expect(s.paidMxn).toBe(0);
    expect(s.remainingMxn).toBe(2000);
    expect(s.suggestedDepositMxn).toBe(600);
    expect(s.paymentStatus).toBe("unpaid");
  });

  it("marca deposit_paid tras anticipo aprobado y sugiere el saldo restante", () => {
    const s = computePaymentSummary({
      orderTotalMxn: 2000,
      entries: [
        { amountMxn: 600, status: "succeeded" },
        { amountMxn: 400, status: "pending" },
        { amountMxn: 500, status: "failed" },
      ],
      depositPercent: 30,
    });
    expect(s.paidMxn).toBe(600);
    expect(s.pendingMxn).toBe(400);
    expect(s.remainingMxn).toBe(1400);
    expect(s.suggestedDepositMxn).toBe(1400);
    expect(s.paymentStatus).toBe("deposit_paid");
  });

  it("marca paid cuando los abonos cubren el total", () => {
    const s = computePaymentSummary({
      orderTotalMxn: 1500,
      entries: [
        { amountMxn: 500, status: "succeeded" },
        { amountMxn: 1000, status: "succeeded" },
      ],
    });
    expect(s.remainingMxn).toBe(0);
    expect(s.suggestedDepositMxn).toBe(0);
    expect(s.paymentStatus).toBe("paid");
  });

  it("marca refunded si solo hubo pagos reembolsados", () => {
    const s = computePaymentSummary({
      orderTotalMxn: 1200,
      entries: [{ amountMxn: 400, status: "refunded" }],
    });
    expect(s.paymentStatus).toBe("refunded");
  });
});
