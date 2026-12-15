import { toMoneyNumber } from "@/core/utils/format";

const EARTH_RADIUS_KM = 6371;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function calculateDistanceKm(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number }
): number {
  const dLat = toRadians(to.lat - from.lat);
  const dLng = toRadians(to.lng - from.lng);
  const lat1 = toRadians(from.lat);
  const lat2 = toRadians(to.lat);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(EARTH_RADIUS_KM * c * 100) / 100;
}

export interface CoveragePolicy {
  baseLat: number;
  baseLng: number;
  freeRadiusKm: number;
  maxCoverageKm: number;
  extraKmRateMxn: number;
}

export interface DistanceChargeResult {
  distanceKm: number;
  billableKm: number;
  surchargeMxn: number;
  outOfStandardCoverage: boolean;
}

export function evaluateCoverage(
  target: { lat: number; lng: number },
  policy: CoveragePolicy
): DistanceChargeResult {
  const distanceKm = calculateDistanceKm(
    { lat: policy.baseLat, lng: policy.baseLng },
    target
  );
  const billableKm = Math.max(0, Math.ceil(distanceKm - policy.freeRadiusKm));
  const surchargeMxn = toMoneyNumber(billableKm * Math.max(0, policy.extraKmRateMxn));
  const outOfStandardCoverage = distanceKm > policy.maxCoverageKm;

  return {
    distanceKm,
    billableKm,
    surchargeMxn,
    outOfStandardCoverage,
  };
}
