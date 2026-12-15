import { describe, expect, it } from "vitest";
import { calculateQuote, type PricingRuleDto } from "./calculator";

const sampleRules: PricingRuleDto[] = [
  {
    id: "r1",
    category: "floor",
    code: "floor_planta_baja",
    label: "Planta baja",
    helperText: null,
    amountMxn: 0,
    isPercentage: false,
  },
  {
    id: "r2",
    category: "floor",
    code: "floor_segundo_piso",
    label: "Segundo piso",
    helperText: null,
    amountMxn: 250,
    isPercentage: false,
  },
  {
    id: "r3",
    category: "electrical",
    code: "elec_cableado_220v",
    label: "Cableado desde centro de carga (220V)",
    helperText: null,
    amountMxn: 450,
    isPercentage: false,
  },
  {
    id: "r4",
    category: "mount",
    code: "mount_mensulas",
    label: "Colgado en pared con ménsulas",
    helperText: null,
    amountMxn: 300,
    isPercentage: false,
  },
  {
    id: "r5",
    category: "extra",
    code: "extra_tuberia_metro",
    label: "Metro adicional de tubería",
    helperText: null,
    amountMxn: 420,
    isPercentage: false,
  },
];

describe("calculateQuote", () => {
  it("calcula instalación base sin equipo ni extras", () => {
    const res = calculateQuote({
      serviceBasePriceMxn: 1200,
      serviceName: "Instalación básica de minisplit",
      selectedRules: [sampleRules[0]],
    });

    expect(res.productsSubtotalMxn).toBe(0);
    expect(res.serviceSubtotalMxn).toBe(1200);
    expect(res.extrasSubtotalMxn).toBe(0);
    expect(res.totalMxn).toBe(1200);
    expect(res.items).toHaveLength(1);
  });

  it("suma equipo seleccionado y cargos extra de piso, electricidad y montaje", () => {
    const res = calculateQuote({
      serviceBasePriceMxn: 1200,
      serviceName: "Instalación básica de minisplit",
      product: {
        id: "p-mirage",
        name: "Mirage Xlife 1 Ton",
        unitPriceMxn: 6199,
      },
      selectedRules: [sampleRules[1], sampleRules[2], sampleRules[3]],
    });

    expect(res.productsSubtotalMxn).toBe(6199);
    expect(res.serviceSubtotalMxn).toBe(1200);
    expect(res.extrasSubtotalMxn).toBe(1000);
    expect(res.totalMxn).toBe(8399);
    expect(res.items).toHaveLength(5);
  });

  it("soporta múltiples equipos, extras por cantidad, distancia y descuentos volumen/B2B/cupón", () => {
    const res = calculateQuote({
      serviceBasePriceMxn: 600,
      serviceName: "Mantenimiento preventivo",
      unitQuantity: 3,
      selectedRules: [sampleRules[0]],
      extraItems: [{ rule: sampleRules[4], quantity: 2 }],
      distanceSurchargeMxn: 200,
      distanceKm: 20,
      volumeDiscountMinQty: 3,
      volumeDiscountPercent: 10,
      isBusinessCustomer: true,
      b2bDiscountPercent: 5,
      coupon: {
        id: "c1",
        code: "VERANO100",
        discountType: "fixed",
        value: 100,
        minOrderMxn: 1000,
      },
    });

    // service: 600 * 3 = 1800
    // extras: 420 * 2 + 200 distance = 1040
    // service+extras = 2840 -> volume 10% = 284 -> rem 2556 -> B2B 5% = 127.8 -> coupon 100
    expect(res.serviceSubtotalMxn).toBe(1800);
    expect(res.extrasSubtotalMxn).toBe(1040);
    expect(res.volumeDiscountMxn).toBe(284);
    expect(res.b2bDiscountMxn).toBe(127.8);
    expect(res.couponDiscountMxn).toBe(100);
    expect(res.couponEligible).toBe(true);
    expect(res.totalMxn).toBe(2328.2);
  });

  it("soporta reglas porcentuales y evita totales negativos con descuento alto", () => {
    const res = calculateQuote({
      serviceBasePriceMxn: 1000,
      serviceName: "Instalación",
      selectedRules: [
        {
          id: "r-pct",
          category: "extra",
          code: "extra_urgencia",
          label: "Servicio urgente",
          helperText: null,
          amountMxn: 15,
          isPercentage: true,
        },
      ],
      discountMxn: 5000,
    });

    expect(res.extrasSubtotalMxn).toBe(150);
    expect(res.discountMxn).toBe(1150);
    expect(res.totalMxn).toBe(0);
  });

  it("no aplica cupón si no alcanza el monto mínimo", () => {
    const res = calculateQuote({
      serviceBasePriceMxn: 400,
      serviceName: "Diagnóstico",
      selectedRules: [],
      coupon: {
        id: "c2",
        code: "MIN2000",
        discountType: "percent",
        value: 20,
        minOrderMxn: 2000,
      },
    });
    expect(res.couponEligible).toBe(false);
    expect(res.couponDiscountMxn).toBe(0);
    expect(res.totalMxn).toBe(400);
  });
});
