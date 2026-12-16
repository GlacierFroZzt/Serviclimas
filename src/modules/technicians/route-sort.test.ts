import { describe, expect, it } from "vitest";
import { sortOrdersForRoute } from "./route-sort";

describe("sortOrdersForRoute", () => {
  const santiago = { lat: 25.4265, lng: -100.1518 };

  it("ordena mañana antes que tarde y por vecino más cercano en cada bloque", () => {
    const sorted = sortOrdersForRoute(
      [
        // Tarde cerca
        { id: 1, scheduledSlot: "tarde", lat: 25.43, lng: -100.15 },
        // Mañana lejos (Monterrey)
        { id: 2, scheduledSlot: "manana", lat: 25.6866, lng: -100.3161 },
        // Mañana cerca (Los Cavazos)
        { id: 3, scheduledSlot: "manana", lat: 25.505, lng: -100.205 },
        // Mañana sin GPS
        { id: 4, scheduledSlot: "manana", lat: null, lng: null },
        // Sin bloque
        { id: 5, scheduledSlot: null, lat: 25.27, lng: -100.01 },
      ],
      santiago
    );

    expect(sorted.map((o) => o.id)).toEqual([3, 2, 4, 1, 5]);
  });
});
