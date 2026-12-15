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
});
