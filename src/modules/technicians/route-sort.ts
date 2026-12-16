import type { ScheduledSlot } from "@/core/config/constants";
import { calculateDistanceKm } from "@/modules/pricing/geo";

export interface RoutableOrder {
  id: number;
  scheduledSlot: ScheduledSlot | null;
  lat: number | null;
  lng: number | null;
}

function slotRank(slot: ScheduledSlot | null): number {
  if (slot === "manana") return 0;
  if (slot === "tarde") return 1;
  return 2;
}

/**
 * Ordena las órdenes del día por bloque horario (mañana -> tarde -> sin bloque)
 * y, dentro de cada bloque, aplica vecino más cercano (Haversine) partiendo de la base.
 */
export function sortOrdersForRoute<T extends RoutableOrder>(
  orders: T[],
  base: { lat: number; lng: number }
): T[] {
  const buckets: [T[], T[], T[]] = [[], [], []];
  for (const order of orders) {
    buckets[slotRank(order.scheduledSlot)].push(order);
  }

  let cursor = { lat: base.lat, lng: base.lng };
  const result: T[] = [];

  for (const bucket of buckets) {
    const withCoords = bucket.filter(
      (o): o is T & { lat: number; lng: number } =>
        o.lat !== null && o.lng !== null
    );
    const withoutCoords = bucket.filter((o) => o.lat === null || o.lng === null);

    const remaining = [...withCoords];
    while (remaining.length > 0) {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < remaining.length; i += 1) {
        const candidate = remaining[i]!;
        const d = calculateDistanceKm(cursor, {
          lat: candidate.lat,
          lng: candidate.lng,
        });
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      const [picked] = remaining.splice(bestIdx, 1);
      if (picked) {
        result.push(picked);
        cursor = { lat: picked.lat, lng: picked.lng };
      }
    }

    result.push(...withoutCoords);
  }

  return result;
}
