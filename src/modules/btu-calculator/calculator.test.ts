import { describe, expect, it } from "vitest";
import { calculateNuevoLeonBtu } from "./calculator";

describe("calculateNuevoLeonBtu", () => {
  it("recomienda 1 Ton para recámara estándar de 12 m² en planta intermedia", () => {
    const res = calculateNuevoLeonBtu({
      lengthM: 4,
      widthM: 3,
      heightM: 2.6,
      people: 2,
      appliances: 1,
      sunExposure: "media",
      roofType: "intermedio",
      isKitchen: false,
    });
    expect(res.areaM2).toBe(12);
    expect(res.recommendedTonnage).toBe(1.0);
  });

  it("sube capacidad por techo directo, sol fuerte y área de sala", () => {
    const res = calculateNuevoLeonBtu({
      lengthM: 5,
      widthM: 4,
      heightM: 3.0,
      people: 4,
      appliances: 2,
      sunExposure: "alta",
      roofType: "techo_directo",
      isKitchen: false,
    });
    expect(res.recommendedTonnage).toBeGreaterThanOrEqual(2.0);
    expect(res.notes.length).toBeGreaterThanOrEqual(3);
  });
});
