import { describe, expect, it } from "vitest";
import { calculateDistanceKm, evaluateCoverage } from "./geo";

const santiagoPolicy = {
  baseLat: 25.4265,
  baseLng: -100.1518,
  freeRadiusKm: 15,
  maxCoverageKm: 70,
  extraKmRateMxn: 25,
};

describe("geo & coverage", () => {
  it("devuelve 0 km en el mismo punto y sin recargo dentro del radio gratuito", () => {
    expect(
      calculateDistanceKm({ lat: 25.4265, lng: -100.1518 }, { lat: 25.4265, lng: -100.1518 })
    ).toBe(0);

    // Los Cavazos, Santiago (~10 km north of base)
    const local = evaluateCoverage({ lat: 25.505, lng: -100.205 }, santiagoPolicy);
    expect(local.distanceKm).toBeLessThan(15);
    expect(local.surchargeMxn).toBe(0);
    expect(local.outOfStandardCoverage).toBe(false);
  });

  it("cobra km extras fuera del radio gratuito y cubre AMM y Montemorelos", () => {
    // Monterrey centro (~33 km northwest of Santiago)
    const monterrey = evaluateCoverage({ lat: 25.6866, lng: -100.3161 }, santiagoPolicy);
    expect(monterrey.distanceKm).toBeGreaterThan(30);
    expect(monterrey.billableKm).toBeGreaterThan(15);
    expect(monterrey.surchargeMxn).toBe(monterrey.billableKm * 25);
    expect(monterrey.outOfStandardCoverage).toBe(false);

    // Montemorelos (~42 km southeast of Santiago)
    const montemorelos = evaluateCoverage({ lat: 25.189, lng: -99.828 }, santiagoPolicy);
    expect(montemorelos.distanceKm).toBeGreaterThan(38);
    expect(montemorelos.outOfStandardCoverage).toBe(false);

    // García (extremo poniente del AMM, ~62 km)
    const garcia = evaluateCoverage({ lat: 25.8153, lng: -100.5944 }, santiagoPolicy);
    expect(garcia.outOfStandardCoverage).toBe(false);

    // Saltillo (~86 km west, outside standard radius)
    const far = evaluateCoverage({ lat: 25.4232, lng: -101.0053 }, santiagoPolicy);
    expect(far.outOfStandardCoverage).toBe(true);
  });
});
