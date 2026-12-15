import { describe, expect, it } from "vitest";
import { calculateDistanceKm, evaluateCoverage } from "./geo";

const culiacanPolicy = {
  baseLat: 24.8053,
  baseLng: -107.3944,
  freeRadiusKm: 12,
  maxCoverageKm: 40,
  extraKmRateMxn: 25,
};

describe("geo & coverage", () => {
  it("devuelve 0 km en el mismo punto y sin recargo dentro del radio gratuito", () => {
    expect(
      calculateDistanceKm({ lat: 24.8053, lng: -107.3944 }, { lat: 24.8053, lng: -107.3944 })
    ).toBe(0);

    const local = evaluateCoverage({ lat: 24.83, lng: -107.41 }, culiacanPolicy);
    expect(local.distanceKm).toBeLessThan(12);
    expect(local.surchargeMxn).toBe(0);
    expect(local.outOfStandardCoverage).toBe(false);
  });

  it("cobra km extras fuera del radio gratuito y marca fuera de cobertura si excede el máximo", () => {
    // Navolato (~29 km west of Culiacán)
    const navolato = evaluateCoverage({ lat: 24.765, lng: -107.702 }, culiacanPolicy);
    expect(navolato.distanceKm).toBeGreaterThan(25);
    expect(navolato.billableKm).toBeGreaterThan(13);
    expect(navolato.surchargeMxn).toBe(navolato.billableKm * 25);
    expect(navolato.outOfStandardCoverage).toBe(false);

    // Mazatlán (~200 km south)
    const far = evaluateCoverage({ lat: 23.2494, lng: -106.4111 }, culiacanPolicy);
    expect(far.outOfStandardCoverage).toBe(true);
  });
});
